import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router';

import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { MultiSelect } from 'primereact/multiselect';
import { Checkbox } from 'primereact/checkbox';

import { inventoryService } from '../../services/inventory.service';
import { catalogRepository } from '../../services/catalog.repository';

import CatalogManagerDialog from '../../components/common/CatalogManagerDialog';

import type {
  CatalogManagerMode,
} from '../../components/common/CatalogManagerDialog';

import { productCategories } from '../../config/catalog';

import type {
  Product,
  ProductDraft,
  ProductImage,
  ProductCategory,
  ProductCondition,
  ProductPrice,
  VehicleCategory,
} from '../../types/product';

import ProductImageManager from './components/ProductImageManager';
import UnsavedChangesDialog from './components/UnsavedChangesDialog';

import './product-form.css';

/* =====================================
   OPCIONES DEL FORMULARIO
===================================== */

const categoryOptions = productCategories.map(
  (category) => ({
    label: category.name,
    value: category.id,
  })
);

const conditionOptions = [
  { label: 'Nuevo', value: 'new' },
  { label: 'Usado', value: 'used' },
  { label: 'Reacondicionado', value: 'refurbished' },
];

const priceOptions = [
  {
    label: 'Mostrar precio',
    value: 'public',
  },
  {
    label: 'Solicitar cotización',
    value: 'quote',
  },
];

/* =====================================
   MODELO DEL FORMULARIO
===================================== */

interface FormValues {
  name: string;
  brand: string;
  description: string;
  category: ProductCategory | null;
  vehicles: VehicleCategory[];
  condition: ProductCondition;
  stock: number | null;
  priceMode: ProductPrice['mode'];
  amount: number | null;
  published: boolean;
  featured: boolean;
  images: ProductImage[];
}

function getInitialValues(
  product?: Product
): FormValues {

  return {

    name: product?.name ?? '',

    brand: product?.brand ?? '',

    description: product?.description ?? '',

    category: product?.category ?? null,

    vehicles: product?.vehicles ?? [],

    condition: product?.condition ?? 'new',

    stock: product?.stock ?? 0,

    priceMode: product?.price.mode ?? 'quote',

    amount:
      product?.price.mode === 'public'
        ? product.price.amount
        : null,

    published: product?.published ?? false,

    featured: product?.featured ?? false,

    images: product?.images ?? [],

  };

}

/* =====================================
   FORMULARIO REUTILIZABLE
===================================== */

interface ProductEditorProps {
  product?: Product;
}

function ProductEditor({
  product,
}: ProductEditorProps) {

  const navigate = useNavigate();

  const [initialValues] = useState(
    () => getInitialValues(product)
  );

  const [form, setForm] = useState(initialValues);

  /* =====================================
     ADMINISTRACIÓN DE MARCAS Y VEHÍCULOS
  ===================================== */

  const [managerMode, setManagerMode] =
    useState<CatalogManagerMode | null>(null);

  const [catalog, setCatalog] = useState(() => ({

    brands: catalogRepository.listBrands(),

    vehicles: catalogRepository.listVehicles(),

  }));

  /* =====================================
     OPCIONES DINÁMICAS DE MARCAS
  ===================================== */

  const brandOptions = catalog.brands.map(
    (item) => ({

      label: item.name,

      value: item.name,

    })
  );

  // Conservar la marca original de productos existentes.

  if (
    form.brand &&
    !brandOptions.some(
      (item) => item.value === form.brand
    )
  ) {

    brandOptions.push({

      label: form.brand,

      value: form.brand,

    });

  }

  /* =====================================
     OPCIONES DINÁMICAS DE VEHÍCULOS
  ===================================== */

  const vehicleOptions = catalog.vehicles.map(
    (item) => ({

      label: item.name,

      value: item.id,

    })
  );

  /* =====================================
     ACTUALIZAR CATÁLOGO
  ===================================== */

  function refreshCatalog() {

    const brands =
      catalogRepository.listBrands();

    const vehicles =
      catalogRepository.listVehicles();

    setCatalog({

      brands,

      vehicles,

    });

    setForm((previous) => ({

      ...previous,

      brand:
        brands.some(
          (item) => item.name === previous.brand
        ) ||
        previous.brand === product?.brand
          ? previous.brand
          : '',

      vehicles: previous.vehicles.filter(
        (id) =>
          vehicles.some(
            (item) => item.id === id
          )
      ),

    }));

  }

  /* =====================================
     CONTROL DE CAMBIOS SIN GUARDAR
  ===================================== */

  const allowNavigation = useRef(false);

  const hasChanges = useMemo(

    () =>
      JSON.stringify(form) !==
      JSON.stringify(initialValues),

    [form, initialValues]

  );

  const [error, setError] = useState('');

  const [imagesBusy, setImagesBusy] =
    useState(false);

  /* =====================================
     ACTUALIZAR CAMPOS
  ===================================== */

  function updateField<K extends keyof FormValues>(

    field: K,

    value: FormValues[K]

  ) {

    setForm((previous) => ({

      ...previous,

      [field]: value,

    }));

  }

  /* =====================================
     GUARDAR PRODUCTO
  ===================================== */

  const handleSubmit = (
    event: FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    setError('');

    try {

      if (imagesBusy) {

        throw new Error(
          'Espera a que termine el procesamiento de fotografías.'
        );

      }

      if (!form.category) {

        throw new Error(
          'Selecciona una categoría.'
        );

      }

      /* VALIDAR VEHÍCULOS COMPATIBLES */

      if (
        !form.vehicles.length ||
        form.vehicles.some(
          (id) =>
            !catalogRepository.getVehicleById(id)
        )
      ) {

        throw new Error(
          'Selecciona al menos un vehículo válido.'
        );

      }

      /* VALIDAR EXISTENCIAS */

      if (form.stock === null) {

        throw new Error(
          'Ingresa las existencias.'
        );

      }

      /* VALIDAR PRECIO */

      if (
        form.priceMode === 'public' &&
        form.amount === null
      ) {

        throw new Error(
          'Ingresa el precio.'
        );

      }

      const price: ProductPrice =
        form.priceMode === 'public'

          ? {
              mode: 'public',
              amount: form.amount ?? 0,
            }

          : {
              mode: 'quote',
            };

      const draft: ProductDraft = {

        name: form.name,

        sku: product?.sku ?? '',

        brand: form.brand,

        description: form.description,

        category: form.category,

        vehicles: form.vehicles,

        condition: form.condition,

        stock: form.stock,

        price,

        published: form.published,

        featured: form.featured,

        images: form.images,

      };

      if (product) {

        inventoryService.update(

          product.id,

          draft

        );

      } else {

        inventoryService.create(draft);

      }

      allowNavigation.current = true;

      navigate('/admin/productos');

    } catch (error) {

      setError(

        error instanceof Error

          ? error.message

          : 'No fue posible guardar el producto.'

      );

    }

  };

  return (

    <div className="product-form-page">

      {/* VALIDAR CAMBIOS SIN GUARDAR */}

      <UnsavedChangesDialog

        active={hasChanges || imagesBusy}

        allowNavigation={allowNavigation}

      />

      {/* ENCABEZADO */}

      <div className="product-form-header">

        <Link

          to="/admin/productos"

          className="product-form-back"

        >

          <i

            className="pi pi-arrow-left"

            aria-hidden="true"

          />

          Regresar a productos

        </Link>

        <h1>

          {product

            ? 'Editar producto'

            : 'Nuevo producto'}

        </h1>

        <p>

          {product

            ? 'Actualiza la información de la pieza.'

            : 'Registra nueva mercancía en el inventario.'}

        </p>

      </div>

      <form

        className="product-editor"

        onSubmit={handleSubmit}

      >

        {/* INFORMACIÓN GENERAL */}

        <section className="product-form-panel">

          <h2>Información general</h2>

          <div className="product-form-grid">

            {/* NOMBRE DEL PRODUCTO */}

            <div className="product-form-field full-width">

              <label htmlFor="product-name">

                Nombre del producto *

              </label>

              <InputText

                id="product-name"

                value={form.name}

                placeholder="Ej. Rines deportivos"

                onChange={(event) =>
                  updateField(
                    'name',
                    event.target.value
                  )
                }

              />

            </div>

            {/* SKU AUTOMÁTICO */}

            <div className="product-form-field">

              <label htmlFor="product-sku">

                SKU

                <span className="product-sku-label">

                  Automático

                </span>

              </label>

              <div className="product-sku-wrapper">

                <i

                  className="pi pi-barcode"

                  aria-hidden="true"

                />

                <InputText

                  id="product-sku"

                  value={product?.sku ?? ''}

                  placeholder="Se generará al guardar"

                  readOnly

                  className="product-sku-input"

                />

                <i

                  className="pi pi-lock"

                  aria-hidden="true"

                />

              </div>

            </div>

            {/* MARCA DINÁMICA */}

            <div className="product-form-field">

              <label htmlFor="product-brand">

                Marca

              </label>

              <div className="catalog-selector-row">

                <Dropdown

                  inputId="product-brand"

                  value={form.brand || null}

                  options={brandOptions}

                  placeholder="Selecciona una marca"

                  filter

                  showClear

                  filterPlaceholder="Buscar marca..."

                  panelClassName="gm-product-dropdown-panel"

                  onChange={(event) =>
                    updateField(
                      'brand',
                      event.value ?? ''
                    )
                  }

                />

                <button

                  type="button"

                  className="catalog-selector-manage"

                  title="Administrar marcas"

                  aria-label="Administrar marcas"

                  onClick={() =>
                    setManagerMode('brands')
                  }

                >

                  <i

                    className="pi pi-plus"

                    aria-hidden="true"

                  />

                </button>

              </div>

            </div>

            {/* CATEGORÍA */}

            <div className="product-form-field">

              <label htmlFor="product-category">

                Categoría *

              </label>

              <Dropdown

                inputId="product-category"

                value={form.category}

                options={categoryOptions}

                placeholder="Seleccionar categoría"

                panelClassName="gm-product-dropdown-panel"

                onChange={(event) =>
                  updateField(
                    'category',
                    event.value
                  )
                }

              />

            </div>

            {/* CONDICIÓN */}

            <div className="product-form-field">

              <label htmlFor="product-condition">

                Condición

              </label>

              <Dropdown

                inputId="product-condition"

                value={form.condition}

                options={conditionOptions}

                panelClassName="gm-product-dropdown-panel"

                onChange={(event) =>
                  updateField(
                    'condition',
                    event.value
                  )
                }

              />

            </div>

            {/* VEHÍCULOS COMPATIBLES DINÁMICOS */}

            <div className="product-form-field full-width">

              <label htmlFor="product-vehicles">

                Vehículos compatibles *

              </label>

              <div className="catalog-selector-row">

                <MultiSelect

                  inputId="product-vehicles"

                  value={form.vehicles}

                  options={vehicleOptions}

                  display="chip"

                  filter

                  filterPlaceholder="Buscar vehículo..."

                  placeholder="Selecciona los vehículos"

                  panelClassName="gm-product-multiselect-panel"

                  onChange={(event) =>
                    updateField(
                      'vehicles',
                      event.value ?? []
                    )
                  }

                />

                <button

                  type="button"

                  className="catalog-selector-manage"

                  title="Administrar vehículos"

                  aria-label="Administrar vehículos"

                  onClick={() =>
                    setManagerMode('vehicles')
                  }

                >

                  <i

                    className="pi pi-plus"

                    aria-hidden="true"

                  />

                </button>

              </div>

            </div>

            {/* DESCRIPCIÓN */}

            <div className="product-form-field full-width">

              <label htmlFor="product-description">

                Descripción *

              </label>

              <InputTextarea

                id="product-description"

                value={form.description}

                rows={5}

                autoResize

                placeholder="Describe la pieza y sus características..."

                onChange={(event) =>
                  updateField(
                    'description',
                    event.target.value
                  )
                }

              />

            </div>

          </div>

        </section>

        {/* PRECIOS Y EXISTENCIAS */}

        <section className="product-form-panel">

          <h2>Precios y existencias</h2>

          <div className="product-form-grid">

            {/* MODALIDAD DE PRECIO */}

            <div className="product-form-field">

              <label htmlFor="product-price-mode">

                Modalidad de precio

              </label>

              <Dropdown

                inputId="product-price-mode"

                value={form.priceMode}

                options={priceOptions}

                panelClassName="gm-product-dropdown-panel"

                onChange={(event) =>
                  updateField(
                    'priceMode',
                    event.value
                  )
                }

              />

            </div>

            {/* EXISTENCIAS */}

            <div className="product-form-field">

              <label htmlFor="product-stock">

                Existencias *

              </label>

              <InputNumber

                inputId="product-stock"

                value={form.stock}

                min={0}

                maxFractionDigits={0}

                useGrouping={false}

                showButtons={!product}

                disabled={Boolean(product)}

                onValueChange={(event) =>
                  updateField(
                    'stock',
                    event.value ?? null
                  )
                }

              />

              {product && (

                <small>

                  Para modificar las existencias,
                  edita la cantidad disponible en{' '}

                  <Link

                    to="/admin/inventario"

                    className="product-form-back"

                  >

                    Inventario

                  </Link>.

                </small>

              )}

            </div>

            {/* PRECIO PÚBLICO */}

            {form.priceMode === 'public' && (

              <div className="product-form-field">

                <label htmlFor="product-amount">

                  Precio (MXN) *

                </label>

                <InputNumber

                  inputId="product-amount"

                  value={form.amount}

                  mode="currency"

                  currency="MXN"

                  locale="es-MX"

                  min={0}

                  minFractionDigits={2}

                  maxFractionDigits={2}

                  onValueChange={(event) =>
                    updateField(
                      'amount',
                      event.value ?? null
                    )
                  }

                />

              </div>

            )}

          </div>

        </section>

        {/* FOTOGRAFÍAS DEL PRODUCTO */}

        <section className="product-form-panel">

          <h2>Fotografías del producto</h2>

          <ProductImageManager

            images={form.images}

            productName={form.name}

            onChange={(images) =>
              updateField('images', images)
            }

            onBusyChange={setImagesBusy}

          />

        </section>

        {/* VISIBILIDAD DEL PRODUCTO */}

        <section className="product-form-panel">

          <h2>Visibilidad del producto</h2>

          {/* PUBLICAR PRODUCTO */}

          <div className="product-form-checkbox">

            <Checkbox

              inputId="product-published"

              checked={form.published}

              onChange={(event) =>
                updateField(
                  'published',
                  event.checked ?? false
                )
              }

            />

            <label htmlFor="product-published">

              <strong>

                Publicar producto

              </strong>

              <span>

                Mostrar la pieza en el catálogo público.

              </span>

            </label>

          </div>

          {/* PRODUCTO DESTACADO */}

          <div className="product-form-checkbox">

            <Checkbox

              inputId="product-featured"

              checked={form.featured}

              onChange={(event) =>
                updateField(
                  'featured',
                  event.checked ?? false
                )
              }

            />

            <label htmlFor="product-featured">

              <strong>

                Producto destacado

              </strong>

              <span>

                Promocionar la pieza en la página principal
                cuando esté publicada.

              </span>

            </label>

          </div>

        </section>

        {/* MENSAJES DE VALIDACIÓN */}

        {error && (

          <div

            className="product-form-error"

            role="alert"

          >

            <i

              className="pi pi-exclamation-circle"

              aria-hidden="true"

            />

            {error}

          </div>

        )}

        {/* ACCIONES */}

        <div className="product-form-actions">

          <Link

            to="/admin/productos"

            className="product-form-cancel"

          >

            Cancelar

          </Link>

          <button

            type="submit"

            className="product-form-save"

            disabled={imagesBusy}

          >

            <i

              className="pi pi-save"

              aria-hidden="true"

            />

            {product

              ? 'Guardar cambios'

              : 'Registrar producto'}

          </button>

        </div>

      </form>

      {/* DIÁLOGO DE ADMINISTRACIÓN DEL CATÁLOGO */}

      {managerMode && (

        <CatalogManagerDialog

          key={managerMode}

          mode={managerMode}

          onHide={() =>
            setManagerMode(null)
          }

          onChanged={refreshCatalog}

        />

      )}

    </div>

  );

}

/* =====================================
   VISTA DE REGISTRO Y EDICIÓN
===================================== */

export default function ProductFormPage() {

  const { id } = useParams<{ id: string }>();

  const product = id

    ? inventoryService.getById(id)

    : undefined;

  if (id && !product) {

    return (

      <div className="product-form-page">

        <h1>Producto no encontrado</h1>

        <p>La pieza solicitada no existe.</p>

        <Link

          to="/admin/productos"

          className="product-form-back"

        >

          Regresar a productos

        </Link>

      </div>

    );

  }

  return (

    <ProductEditor

      key={id ?? 'new'}

      product={product}

    />

  );

}