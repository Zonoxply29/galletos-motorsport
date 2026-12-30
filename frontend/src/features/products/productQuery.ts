import type { Product } from '../../types/product';

/* =====================================
   TIPOS DE FILTROS
===================================== */

export type SortOrder =
  | 'featured'
  | 'price-asc'
  | 'price-desc';

export type Availability =
  | 'todos'
  | 'available'
  | 'unavailable';

/* =====================================
   MODELO DE CONSULTA
===================================== */

export interface ProductQuery {

  search: string;

  category: string;

  vehicle: string;

  brand?: string;

  availability: Availability;

  sortOrder: SortOrder;

}

/* =====================================
   ETIQUETAS DE PRODUCTOS
===================================== */

export interface ProductLabels {

  category: (
    id: Product['category']
  ) => string;

  vehicle: (
    id: Product['vehicles'][number]
  ) => string;

}

/* =====================================
   NORMALIZAR TEXTO
===================================== */

function normalize(value: string): string {

  return value

    .normalize('NFD')

    .replace(/\p{Diacritic}/gu, '')

    .toLocaleLowerCase('es-MX')

    .trim()

    .replace(/\s+/g, ' ');

}

/* =====================================
   CONSULTAR PRODUCTOS
===================================== */

export function queryProducts(

  products: readonly Product[],

  query: ProductQuery,

  labels: ProductLabels,

): Product[] {

  const search = normalize(query.search);

  const selectedBrand = normalize(
    query.brand ?? ''
  );

  return products

    .filter((product) => {

      /* MOSTRAR ÚNICAMENTE PRODUCTOS PUBLICADOS */

      if (!product.published) {

        return false;

      }

      /* =====================================
         TEXTO DE BÚSQUEDA
      ===================================== */

      const text = normalize([

        product.name,

        product.description,

        product.sku,

        product.brand,

        labels.category(product.category),

        ...product.vehicles.map(
          labels.vehicle
        ),

      ].join(' '));

      /* =====================================
         FILTRO POR CATEGORÍA
      ===================================== */

      const matchesCategory =

        query.category === 'todos' ||

        product.category === query.category;

      /* =====================================
         FILTRO POR VEHÍCULO
      ===================================== */

      const matchesVehicle =

        query.vehicle === 'todos' ||

        product.vehicles.includes(
          query.vehicle
        );

      /* =====================================
         FILTRO POR MARCA
      ===================================== */

      const matchesBrand =

        !selectedBrand ||

        selectedBrand === 'todos' ||

        normalize(product.brand) ===
          selectedBrand;

      /* =====================================
         FILTRO POR DISPONIBILIDAD
      ===================================== */

      const matchesAvailability =

        query.availability === 'todos' ||

        (
          query.availability === 'available' &&
          product.stock > 0
        ) ||

        (
          query.availability === 'unavailable' &&
          product.stock <= 0
        );

      /* =====================================
         FILTRO POR BÚSQUEDA
      ===================================== */

      const matchesSearch =
        text.includes(search);

      /* =====================================
         RESULTADO FINAL
      ===================================== */

      return (

        matchesCategory &&

        matchesVehicle &&

        matchesBrand &&

        matchesAvailability &&

        matchesSearch

      );

    })

    /* =====================================
       ORDENAMIENTO DE PRODUCTOS
    ===================================== */

    .sort((first, second) => {

      /* PRODUCTOS DESTACADOS */

      if (query.sortOrder === 'featured') {

        return (

          Number(second.featured) -

          Number(first.featured)

        );

      }

      /* =====================================
         PRODUCTOS POR COTIZACIÓN

         No tienen un precio comparable,
         por lo que aparecen al final.
      ===================================== */

      if (first.price.mode === 'quote') {

        return second.price.mode === 'quote'
          ? 0
          : 1;

      }

      if (second.price.mode === 'quote') {

        return -1;

      }

      /* =====================================
         ORDENAMIENTO POR PRECIO
      ===================================== */

      const difference =

        first.price.amount -

        second.price.amount;

      return query.sortOrder === 'price-asc'

        ? difference

        : -difference;

    });

}