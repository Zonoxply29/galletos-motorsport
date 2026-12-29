import { vehicleCategories } from '../config/catalog';
import { productRepository } from './product.repository';

/* =====================================
   TIPOS DE DATOS
===================================== */

export interface CatalogBrand {
  id: string;
  name: string;
}

export interface CatalogVehicle {
  id: string;
  name: string;
  brand: string;
}

interface CatalogData {
  brands: CatalogBrand[];
  vehicles: CatalogVehicle[];
}

/* =====================================
   ALMACENAMIENTO LOCAL
===================================== */

const STORAGE_KEY =
  'galletos-motorsport-catalog-v1';

/* =====================================
   NORMALIZAR TEXTO
===================================== */

function normalize(value: string): string {

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');

}

/* =====================================
   VALIDAR NOMBRE
===================================== */

function validateName(value: string): string {

  const name = value.trim().replace(/\s+/g, ' ');

  if (!name) {

    throw new Error(
      'El nombre es obligatorio.'
    );

  }

  if (name.length > 80) {

    throw new Error(
      'El nombre no puede superar los 80 caracteres.'
    );

  }

  return name;

}

/* =====================================
   DATOS INICIALES
===================================== */

function getInitialData(): CatalogData {

  /* INCLUIR PRODUCTOS ACTIVOS Y ELIMINADOS */

  const products = productRepository.listAll();

  const brands: CatalogBrand[] = [];

  const initialBrands = [

    ...vehicleCategories.map(
      (vehicle) => vehicle.brand
    ),

    ...products.map(
      (product) => product.brand
    ),

  ];

  initialBrands.forEach((value) => {

    const name = value.trim();

    if (
      name &&
      !brands.some(
        (brand) =>
          normalize(brand.name) === normalize(name)
      )
    ) {

      brands.push({

        id: crypto.randomUUID(),

        name,

      });

    }

  });

  const vehicles: CatalogVehicle[] =
    vehicleCategories.map((vehicle) => ({

      id: vehicle.id,

      name: vehicle.name,

      brand: vehicle.brand,

    }));

  /* CONSERVAR VEHÍCULOS DE PRODUCTOS EXISTENTES */

  products.forEach((product) => {

    product.vehicles.forEach((vehicleId) => {

      if (
        !vehicles.some(
          (vehicle) => vehicle.id === vehicleId
        )
      ) {

        vehicles.push({

          id: vehicleId,

          name: vehicleId,

          brand: 'Por confirmar',

        });

      }

    });

  });

  /* CONSERVAR MARCAS DE VEHÍCULOS RECUPERADOS */

  vehicles.forEach((vehicle) => {

    if (
      !brands.some(
        (brand) =>
          normalize(brand.name) ===
          normalize(vehicle.brand)
      )
    ) {

      brands.push({

        id: crypto.randomUUID(),

        name: vehicle.brand,

      });

    }

  });

  return {

    brands,

    vehicles,

  };

}

/* =====================================
   GUARDAR CATÁLOGO
===================================== */

function persistCatalog(data: CatalogData): void {

  try {

    localStorage.setItem(

      STORAGE_KEY,

      JSON.stringify(data)

    );

  } catch {

    throw new Error(
      'No fue posible guardar los cambios del catálogo.'
    );

  }

}

/* =====================================
   LEER CATÁLOGO
===================================== */

function readCatalog(): CatalogData {

  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored) {

    try {

      const parsed = JSON.parse(stored);

      if (
        Array.isArray(parsed.brands) &&
        Array.isArray(parsed.vehicles)
      ) {

        return parsed as CatalogData;

      }

    } catch {

      throw new Error(
        'No fue posible leer el catálogo almacenado.'
      );

    }

    throw new Error(
      'Los datos del catálogo no tienen un formato válido.'
    );

  }

  const initialData = getInitialData();

  persistCatalog(initialData);

  return initialData;

}

/* =====================================
   ORDENAR POR NOMBRE
===================================== */

function sortByName<T extends { name: string }>(
  items: T[]
): T[] {

  return [...items].sort(

    (first, second) =>
      first.name.localeCompare(
        second.name,
        'es',
        { sensitivity: 'base' }
      )

  );

}

/* =====================================
   REPOSITORIO DEL CATÁLOGO
===================================== */

export const catalogRepository = {

  /* =====================================
     OBTENER MARCAS
  ===================================== */

  listBrands(): CatalogBrand[] {

    return sortByName(
      readCatalog().brands
    );

  },

  /* =====================================
     OBTENER VEHÍCULOS
  ===================================== */

  listVehicles(): CatalogVehicle[] {

    return sortByName(
      readCatalog().vehicles
    );

  },

  /* =====================================
     OBTENER VEHÍCULO POR ID
  ===================================== */

  getVehicleById(
    id: string
  ): CatalogVehicle | undefined {

    return readCatalog().vehicles.find(

      (vehicle) => vehicle.id === id

    );

  },

  /* =====================================
     AGREGAR MARCA
  ===================================== */

  createBrand(value: string): CatalogBrand {

    const data = readCatalog();

    const name = validateName(value);

    const exists = data.brands.some(

      (brand) =>
        normalize(brand.name) === normalize(name)

    );

    if (exists) {

      throw new Error(
        'Esta marca ya se encuentra registrada.'
      );

    }

    const brand: CatalogBrand = {

      id: crypto.randomUUID(),

      name,

    };

    data.brands.push(brand);

    persistCatalog(data);

    return brand;

  },

  /* =====================================
     EDITAR MARCA
  ===================================== */

  updateBrand(
    id: string,
    value: string
  ): CatalogBrand {

    const data = readCatalog();

    const brand = data.brands.find(
      (item) => item.id === id
    );

    if (!brand) {

      throw new Error(
        'La marca seleccionada no existe.'
      );

    }

    const name = validateName(value);

    const duplicate = data.brands.some(

      (item) =>

        item.id !== id &&

        normalize(item.name) === normalize(name)

    );

    if (duplicate) {

      throw new Error(
        'Ya existe una marca con este nombre.'
      );

    }

    if (brand.name === name) {

      return brand;

    }

    /* VALIDAR PRODUCTOS ACTIVOS Y ELIMINADOS */

    const usedByProducts =
      productRepository.listAll().some(

        (product) =>
          normalize(product.brand) ===
          normalize(brand.name)

      );

    const usedByVehicles = data.vehicles.some(

      (vehicle) =>
        normalize(vehicle.brand) ===
        normalize(brand.name)

    );

    if (usedByProducts || usedByVehicles) {

      throw new Error(
        'No puedes editar esta marca porque está asociada a productos activos, eliminados o vehículos.'
      );

    }

    const updatedBrand: CatalogBrand = {

      ...brand,

      name,

    };

    data.brands = data.brands.map(

      (item) =>
        item.id === id
          ? updatedBrand
          : item

    );

    persistCatalog(data);

    return updatedBrand;

  },

  /* =====================================
     ELIMINAR MARCA
  ===================================== */

  deleteBrand(id: string): void {

    const data = readCatalog();

    const brand = data.brands.find(

      (item) => item.id === id

    );

    if (!brand) {

      throw new Error(
        'La marca seleccionada no existe.'
      );

    }

    /* PROTEGER REFERENCIAS HISTÓRICAS */

    const usedByProducts =
      productRepository.listAll().some(

        (product) =>
          normalize(product.brand) ===
          normalize(brand.name)

      );

    const usedByVehicles = data.vehicles.some(

      (vehicle) =>
        normalize(vehicle.brand) ===
        normalize(brand.name)

    );

    if (usedByProducts || usedByVehicles) {

      throw new Error(
        'No puedes eliminar esta marca porque está asociada a productos activos, eliminados o vehículos.'
      );

    }

    data.brands = data.brands.filter(

      (item) => item.id !== id

    );

    persistCatalog(data);

  },

  /* =====================================
     AGREGAR VEHÍCULO
  ===================================== */

  createVehicle(
    value: string,
    brandValue: string
  ): CatalogVehicle {

    const data = readCatalog();

    const name = validateName(value);

    const brandName = validateName(brandValue);

    const brand = data.brands.find(

      (item) =>
        normalize(item.name) === normalize(brandName)

    );

    if (!brand) {

      throw new Error(
        'Primero registra o selecciona una marca válida.'
      );

    }

    const duplicate = data.vehicles.some(

      (vehicle) =>

        normalize(vehicle.name) === normalize(name) &&

        normalize(vehicle.brand) ===
          normalize(brand.name)

    );

    if (duplicate) {

      throw new Error(
        'Este vehículo ya se encuentra registrado.'
      );

    }

    const vehicle: CatalogVehicle = {

      id: crypto.randomUUID(),

      name,

      brand: brand.name,

    };

    data.vehicles.push(vehicle);

    persistCatalog(data);

    return vehicle;

  },

  /* =====================================
     EDITAR VEHÍCULO
  ===================================== */

  updateVehicle(
    id: string,
    value: string,
    brandValue: string
  ): CatalogVehicle {

    const data = readCatalog();

    const vehicle = data.vehicles.find(

      (item) => item.id === id

    );

    if (!vehicle) {

      throw new Error(
        'El vehículo seleccionado no existe.'
      );

    }

    const isOriginalVehicle =
      vehicleCategories.some(

        (item) => item.id === id

      );

    if (isOriginalVehicle) {

      throw new Error(
        'Este vehículo forma parte de la configuración original del sitio y no puede modificarse.'
      );

    }

    const name = validateName(value);

    const brandName = validateName(brandValue);

    const brand = data.brands.find(

      (item) =>
        normalize(item.name) === normalize(brandName)

    );

    if (!brand) {

      throw new Error(
        'Selecciona una marca válida.'
      );

    }

    const duplicate = data.vehicles.some(

      (item) =>

        item.id !== id &&

        normalize(item.name) === normalize(name) &&

        normalize(item.brand) === normalize(brand.name)

    );

    if (duplicate) {

      throw new Error(
        'Ya existe un vehículo con estos datos.'
      );

    }

    /* VALIDAR SI REALMENTE EXISTEN CAMBIOS */

    if (
      vehicle.name === name &&
      vehicle.brand === brand.name
    ) {

      return vehicle;

    }

    /* PROTEGER COMPATIBILIDAD DE PRODUCTOS */

    const usedByProducts =
      productRepository.listAll().some(

        (product) =>
          product.vehicles.includes(id)

      );

    if (usedByProducts) {

      throw new Error(
        'No puedes editar este vehículo porque está asociado a productos activos o eliminados.'
      );

    }

    const updatedVehicle: CatalogVehicle = {

      ...vehicle,

      name,

      brand: brand.name,

    };

    data.vehicles = data.vehicles.map(

      (item) =>
        item.id === id
          ? updatedVehicle
          : item

    );

    persistCatalog(data);

    return updatedVehicle;

  },

  /* =====================================
     ELIMINAR VEHÍCULO
  ===================================== */

  deleteVehicle(id: string): void {

    const data = readCatalog();

    const vehicle = data.vehicles.find(

      (item) => item.id === id

    );

    if (!vehicle) {

      throw new Error(
        'El vehículo seleccionado no existe.'
      );

    }

    const isOriginalVehicle =
      vehicleCategories.some(

        (item) => item.id === id

      );

    if (isOriginalVehicle) {

      throw new Error(
        'No puedes eliminar un vehículo original del sitio.'
      );

    }

    /* VALIDAR PRODUCTOS ACTIVOS Y ELIMINADOS */

    const usedByProducts =
      productRepository.listAll().some(

        (product) =>
          product.vehicles.includes(id)

      );

    if (usedByProducts) {

      throw new Error(
        'No puedes eliminar este vehículo porque está asociado a productos activos o eliminados.'
      );

    }

    data.vehicles = data.vehicles.filter(

      (item) => item.id !== id

    );

    persistCatalog(data);

  },

};