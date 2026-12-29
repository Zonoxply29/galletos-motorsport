import {
  productCategories,
} from '../config/catalog';

import { productRepository } from './product.repository';
import { catalogRepository } from './catalog.repository';

import { queryProducts } from '../features/products/productQuery';

import type {
  ProductQuery,
} from '../features/products/productQuery';

import type {
  ProductCategory,
  VehicleCategory,
} from '../types/product';

/* =====================================
   ETIQUETAS DE PRODUCTOS
===================================== */

export const productLabels = {

  /* CATEGORÍAS DE PRODUCTOS */

  category: (id: ProductCategory): string =>

    productCategories.find(
      (item) => item.id === id
    )?.name ?? id,

  /* VEHÍCULOS DINÁMICOS */

  vehicle: (id: VehicleCategory): string =>

    catalogRepository.getVehicleById(id)?.name ?? id,

};

/* =====================================
   SERVICIO DE PRODUCTOS
===================================== */

export const productService = {

  /* =====================================
     LISTADO Y FILTROS DE PRODUCTOS
  ===================================== */

  list(query: ProductQuery) {

    return queryProducts(

      productRepository.list(),

      query,

      productLabels

    );

  },

  /* =====================================
     OBTENER PRODUCTO POR SLUG
  ===================================== */

  getBySlug(slug: string) {

    return productRepository.list().find(

      (product) =>

        product.published &&

        product.slug === slug

    );

  },

  /* =====================================
     PRODUCTOS DESTACADOS
  ===================================== */

  getFeatured() {

    return productRepository.list().filter(

      (product) =>

        product.published &&

        product.featured

    );

  },

  /* =====================================
     ÚLTIMAS NOVEDADES
  ===================================== */

  getLatest(

    limit = 3,

    excludedIds: readonly string[] = []

  ) {

    return productRepository

      .list()

      .filter(

        (product) =>

          product.published &&

          !excludedIds.includes(product.id)

      )

      .sort(

        (first, second) =>

          Date.parse(second.createdAt) -

          Date.parse(first.createdAt)

      )

      .slice(0, Math.max(0, limit));

  },

  /* =====================================
     VEHÍCULOS DISPONIBLES EN EL CATÁLOGO
  ===================================== */

  getAvailableVehicles() {

    const products = productRepository

      .list()

      .filter(
        (product) => product.published
      );

    const availableVehicleIds = new Set(

      products.flatMap(
        (product) => product.vehicles
      )

    );

    return catalogRepository

      .listVehicles()

      .filter(

        (vehicle) =>
          availableVehicleIds.has(vehicle.id)

      );

  },

  /* =====================================
     MARCAS DISPONIBLES EN EL CATÁLOGO
  ===================================== */

  getAvailableBrands() {

    const products = productRepository

      .list()

      .filter(
        (product) => product.published
      );

    const availableBrands = new Set(

      products.map(

        (product) =>
          product.brand.trim().toLowerCase()

      )

    );

    return catalogRepository

      .listBrands()

      .filter(

        (brand) =>

          availableBrands.has(
            brand.name.trim().toLowerCase()
          )

      );

  },

};