import { mockProducts } from '../mocks/products.mock';

import type {
  Product,
  ProductDraft,
} from '../types/product';

import { calculateStock } from '../types/inventory';

import type {
  InventoryMovement,
  MovementDraft,
  MovementType,
} from '../types/inventory';

const STORAGE_KEY = 'galletos-motorsport-products-v1';

/* =====================================
   ESTRUCTURA DEL ALMACENAMIENTO
===================================== */

interface InventoryState {
  version: 2;
  products: Product[];
  movements: InventoryMovement[];
}

/* =====================================
   LECTURA DEL INVENTARIO
===================================== */

function readState(): InventoryState {

  try {

    const raw = localStorage.getItem(STORAGE_KEY);

    if (raw === null) {
      return {
        version: 2,
        products: structuredClone(mockProducts),
        movements: [],
      };
    }

    const parsed = JSON.parse(raw);

    // Compatibilidad con productos registrados anteriormente.

    if (Array.isArray(parsed)) {
      return {
        version: 2,
        products: parsed as Product[],
        movements: [],
      };
    }

    if (
      parsed?.version === 2 &&
      Array.isArray(parsed.products) &&
      Array.isArray(parsed.movements)
    ) {
      return parsed as InventoryState;
    }

  } catch {

    throw new Error(
      'No fue posible leer el inventario local. No se sobrescribieron los datos.'
    );

  }

  throw new Error(
    'El formato del inventario guardado no es válido.'
  );
}

/* =====================================
   LECTURA DE PRODUCTOS
===================================== */

function readProducts(): Product[] {
  return readState().products;
}

/* =====================================
   PRODUCTOS ACTIVOS
===================================== */

function isActiveProduct(product: Product): boolean {

  return !product.deletedAt;

}

function readActiveProducts(): Product[] {

  return readProducts().filter(isActiveProduct);

}

/* =====================================
   ALMACENAMIENTO DEL INVENTARIO
===================================== */

function persistState(state: InventoryState) {

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );

  } catch {

    throw new Error(
      'No fue posible guardar el inventario en el navegador. No se aplicó la operación.'
    );

  }
}

/* =====================================
   GENERACIÓN DE MOVIMIENTOS
===================================== */

function createMovement(
  state: InventoryState,
  product: Product,
  type: MovementType,
  previousStock: number,
  newStock: number,
  reason: string,
  notes: string
): InventoryMovement {

  const sequence = state.movements.reduce(
    (max, item) => {

      const number = Number(
        item.folio.replace(/^GAL-MOV-/, '')
      );

      return Number.isSafeInteger(number)
        ? Math.max(max, number)
        : max;

    },
    0
  ) + 1;

  if (!Number.isSafeInteger(sequence)) {
    throw new Error(
      'No fue posible generar el folio.'
    );
  }

  return {

    id: crypto.randomUUID(),

    folio: `GAL-MOV-${String(sequence).padStart(6, '0')}`,

    productId: product.id,

    sku: product.sku,

    productName: product.name,

    type,

    previousStock,

    newStock,

    change: newStock - previousStock,

    reason,

    notes,

    createdAt: new Date().toISOString(),

  };
}

/* =====================================
   GENERACIÓN DE SLUG
===================================== */

function createSlug(name: string) {

  return (
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'producto'
  );
}

function createUniqueSlug(
  name: string,
  products: Product[]
) {

  const baseSlug = createSlug(name);

  let slug = baseSlug;

  let counter = 2;

  while (
    products.some((product) => product.slug === slug)
  ) {
    slug = `${baseSlug}-${counter}`;

    counter++;
  }

  return slug;
}

/* =====================================
   GENERACIÓN AUTOMÁTICA DE SKU
===================================== */

function generateSku(
  category: Product['category'],
  products: Product[]
): string {

  const prefixes: Record<Product['category'], string> = {
    rines: 'RIN',
    spoilers: 'SPO',
    defensas: 'DEF',
    refacciones: 'REF',
    accesorios: 'ACC',
    otros: 'OTR',
  };

  const prefix = prefixes[category] ?? 'OTR';

  const baseSku = `GAL-${prefix}-`;

  let maxNumber = 0;

  for (const product of products) {

    const sku = product.sku
      .trim()
      .toUpperCase();

    if (!sku.startsWith(baseSku)) {
      continue;
    }

    const suffix = sku.slice(baseSku.length);

    if (!/^\d+$/.test(suffix)) {
      continue;
    }

    const number = Number(suffix);

    if (
      Number.isSafeInteger(number) &&
      number > maxNumber
    ) {
      maxNumber = number;
    }

  }

  const nextNumber = maxNumber + 1;

  if (!Number.isSafeInteger(nextNumber)) {
    throw new Error(
      'No fue posible generar un nuevo SKU.'
    );
  }

  return `${baseSku}${String(nextNumber).padStart(3, '0')}`;
}

/* =====================================
   VALIDACIONES DE PRODUCTOS
===================================== */

function validateProduct(
  draft: ProductDraft,
  products: Product[],
  id?: string
) {

  if (!draft.name.trim()) {
    throw new Error(
      'El nombre del producto es obligatorio.'
    );
  }

  if (!draft.sku.trim()) {
    throw new Error(
      'El SKU es obligatorio.'
    );
  }

  const duplicateSku = products.some(
    (product) =>
      product.id !== id &&
      product.sku.trim().toUpperCase() ===
        draft.sku.trim().toUpperCase()
  );

  if (duplicateSku) {
    throw new Error(
      'Ya existe un producto con este SKU.'
    );
  }

  if (!draft.description.trim()) {
    throw new Error(
      'La descripción del producto es obligatoria.'
    );
  }

  if (draft.vehicles.length === 0) {
    throw new Error(
      'Selecciona al menos un vehículo compatible.'
    );
  }

  if (
    !Number.isSafeInteger(draft.stock) ||
    draft.stock < 0
  ) {
    throw new Error(
      'El stock debe ser un número entero positivo o cero.'
    );
  }

  if (
    draft.price.mode === 'public' &&
    (
      !Number.isFinite(draft.price.amount) ||
      draft.price.amount <= 0
    )
  ) {
    throw new Error(
      'Ingresa un precio válido mayor a cero.'
    );
  }
}

/* =====================================
   REPOSITORIO DE PRODUCTOS
===================================== */

export const productRepository = {

  /* =====================================
     OBTENER PRODUCTOS ACTIVOS
  ===================================== */

  list(): Product[] {

    return readActiveProducts();

  },

  /* =====================================
     OBTENER TODOS LOS PRODUCTOS

     Incluye productos eliminados.
     Reservado para consultas históricas.
  ===================================== */

  listAll(): Product[] {

    return readProducts();

  },

  /* =====================================
     OBTENER PRODUCTOS ELIMINADOS
  ===================================== */

  listDeleted(): Product[] {

    return readProducts().filter(
      (product) => !isActiveProduct(product)
    );

  },

  /* =====================================
     OBTENER PRODUCTO ACTIVO POR ID
  ===================================== */

  getById(id: string): Product | undefined {

    return readActiveProducts().find(
      (product) => product.id === id
    );

  },

  /* =====================================
     CONSULTA HISTÓRICA POR ID
  ===================================== */

  getByIdIncludingDeleted(
    id: string
  ): Product | undefined {

    return readProducts().find(
      (product) => product.id === id
    );

  },

  /* =====================================
     CREAR O ACTUALIZAR PRODUCTO
  ===================================== */

  save(
    draft: ProductDraft,
    id?: string
  ): Product {

    const state = readState();

    const products = state.products;

    const existingProduct = id
      ? products.find(
          (product) => product.id === id
        )
      : undefined;

    if (id && !existingProduct) {
      throw new Error(
        'El producto no existe.'
      );
    }

    /* IMPEDIR EDICIÓN DE PRODUCTOS ELIMINADOS */

    if (
      existingProduct &&
      !isActiveProduct(existingProduct)
    ) {

      throw new Error(
        'No puedes editar un producto eliminado.'
      );

    }

    /* GENERACIÓN AUTOMÁTICA DE SKU */

    const sku =
      existingProduct?.sku ??
      generateSku(draft.category, products);

    /* CONSERVAR STOCK AL EDITAR */

    const preparedDraft: ProductDraft = {
      ...draft,

      stock: existingProduct?.stock ?? draft.stock,

      sku,
    };

    /* VALIDAR PRODUCTO */

    validateProduct(
      preparedDraft,
      products,
      id
    );

    /* PREPARAR PRODUCTO */

    const savedProduct: Product = {

      ...preparedDraft,

      id:
        existingProduct?.id ??
        crypto.randomUUID(),

      slug:
        existingProduct?.slug ??
        createUniqueSlug(
          preparedDraft.name,
          products
        ),

      createdAt:
        existingProduct?.createdAt ??
        new Date().toISOString(),

      name: preparedDraft.name.trim(),

      sku,

      description:
        preparedDraft.description.trim(),

      brand:
        preparedDraft.brand.trim() || 'Por confirmar',

      deletedAt: null,

    };

    /* ACTUALIZAR PRODUCTOS */

    const updatedProducts = existingProduct

      ? products.map((product) =>
          product.id === existingProduct.id
            ? savedProduct
            : product
        )

      : [...products, savedProduct];

    /* CONSERVAR HISTORIAL EXISTENTE */

    const movements = [...state.movements];

    /* REGISTRAR EXISTENCIAS INICIALES */

    if (
      !existingProduct &&
      savedProduct.stock > 0
    ) {

      movements.push(
        createMovement(
          state,
          savedProduct,
          'entry',
          0,
          savedProduct.stock,
          'Existencias iniciales',
          ''
        )
      );

    }

    /* GUARDAR INVENTARIO */

    persistState({
      ...state,
      products: updatedProducts,
      movements,
    });

    return savedProduct;

  },

  /* =====================================
     ELIMINACIÓN LÓGICA DE PRODUCTOS
  ===================================== */

  delete(id: string): Product {

    const state = readState();

    const product = state.products.find(
      (item) => item.id === id
    );

    /* VALIDAR EXISTENCIA */

    if (!product) {

      throw new Error(
        'El producto no existe.'
      );

    }

    /* IMPEDIR ELIMINACIÓN DUPLICADA */

    if (!isActiveProduct(product)) {

      throw new Error(
        'El producto ya fue eliminado.'
      );

    }

    /* PROTEGER EXISTENCIAS DEL INVENTARIO */

    if (product.stock > 0) {

      throw new Error(
        'No puedes eliminar un producto que todavía tiene existencias. Despublícalo si deseas retirarlo del catálogo.'
      );

    }

    /* PREPARAR PRODUCTO ELIMINADO */

    const deletedProduct: Product = {

      ...product,

      published: false,

      featured: false,

      deletedAt: new Date().toISOString(),

    };

    /* CONSERVAR DATOS E HISTORIAL */

    persistState({

      ...state,

      products: state.products.map(
        (item) =>
          item.id === id

            ? deletedProduct

            : item
      ),

    });

    return deletedProduct;

  },

  /* =====================================
     RESTAURAR PRODUCTOS ELIMINADOS
  ===================================== */

  restore(id: string): Product {

    const state = readState();

    const product = state.products.find(
      (item) => item.id === id
    );

    /* VALIDAR EXISTENCIA */

    if (!product) {

      throw new Error(
        'El producto no existe.'
      );

    }

    /* IMPEDIR RESTAURACIÓN DUPLICADA */

    if (isActiveProduct(product)) {

      throw new Error(
        'El producto no se encuentra eliminado.'
      );

    }

    /* PREPARAR PRODUCTO RESTAURADO */

    const restoredProduct: Product = {

      ...product,

      deletedAt: null,

      published: false,

      featured: false,

    };

    /* ACTUALIZAR PRODUCTOS */

    persistState({

      ...state,

      products: state.products.map(
        (item) =>
          item.id === id

            ? restoredProduct

            : item
      ),

    });

    return restoredProduct;

  },

  /* =====================================
     LISTAR MOVIMIENTOS
  ===================================== */

  listMovements(): InventoryMovement[] {

    return [...readState().movements].reverse();

  },

  /* =====================================
     REGISTRAR MOVIMIENTO DE INVENTARIO
  ===================================== */

  registerMovement(
    draft: MovementDraft
  ): InventoryMovement {

    const state = readState();

    const product = state.products.find(
      (item) => item.id === draft.productId
    );

    if (!product) {
      throw new Error(
        'El producto no existe.'
      );
    }

    /* IMPEDIR MOVIMIENTOS EN PRODUCTOS ELIMINADOS */

    if (!isActiveProduct(product)) {

      throw new Error(
        'No puedes modificar las existencias de un producto eliminado.'
      );

    }

    /* VALIDAR EXISTENCIAS ACTUALES */

    if (product.stock !== draft.expectedStock) {

      throw new Error(
        'Las existencias cambiaron. Cierra el diálogo y revisa el stock actualizado.'
      );

    }

    /* VALIDAR MOTIVO Y OBSERVACIONES */

    const reason = draft.reason.trim();

    const notes = draft.notes.trim();

    if (!reason) {

      throw new Error(
        'Ingresa el motivo del movimiento.'
      );

    }

    if (
      reason.length > 150 ||
      notes.length > 500
    ) {

      throw new Error(
        'El motivo o las observaciones exceden la longitud permitida.'
      );

    }

    /* CALCULAR NUEVAS EXISTENCIAS */

    const newStock = calculateStock(
      product.stock,
      draft.type,
      draft.quantity
    );

    /* GENERAR MOVIMIENTO */

    const movement = createMovement(
      state,
      product,
      draft.type,
      product.stock,
      newStock,
      reason,
      notes
    );

    /* GUARDAR EXISTENCIAS E HISTORIAL */

    persistState({

      ...state,

      products: state.products.map(
        (item) =>
          item.id === product.id

            ? {
                ...item,
                stock: newStock,
              }

            : item
      ),

      movements: [
        ...state.movements,
        movement,
      ],

    });

    return movement;

  },

};