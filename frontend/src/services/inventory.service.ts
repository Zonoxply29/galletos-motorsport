import { productRepository } from './product.repository';

import type { ProductDraft } from '../types/product';
import type { MovementDraft } from '../types/inventory';

export const LOW_STOCK_LIMIT = 3;

export const inventoryService = {

  /* OBTENER PRODUCTOS ACTIVOS */

  list() {
    return productRepository.list();
  },

  /* OBTENER PRODUCTO POR ID */

  getById(id: string) {
    return productRepository.getById(id);
  },

  /* REGISTRAR PRODUCTO */

  create(draft: ProductDraft) {
    return productRepository.save(draft);
  },

  /* ACTUALIZAR PRODUCTO */

  update(id: string, draft: ProductDraft) {
    return productRepository.save(draft, id);
  },

  /* =====================================
     ELIMINACIÓN LÓGICA DE PRODUCTOS
  ===================================== */

  delete(id: string) {
    return productRepository.delete(id);
  },

  /* =====================================
     RESTAURAR PRODUCTOS ELIMINADOS
  ===================================== */

  restore(id: string) {
    return productRepository.restore(id);
  },

  /* =====================================
     CONSULTAR PRODUCTOS ELIMINADOS
  ===================================== */

  listDeleted() {

    return productRepository
      .listDeleted()
      .sort(
        (first, second) =>
          Date.parse(second.deletedAt ?? '') -
          Date.parse(first.deletedAt ?? '')
      );

  },

  /* CONSULTAR TODOS LOS PRODUCTOS */

  listAll() {
    return productRepository.listAll();
  },

  /* CONSULTAR PRODUCTO HISTÓRICO */

  getByIdIncludingDeleted(id: string) {
    return productRepository.getByIdIncludingDeleted(id);
  },

  /* =====================================
     MOVIMIENTOS DE INVENTARIO
  ===================================== */

  /* CONSULTAR MOVIMIENTOS */

  listMovements() {
    return productRepository.listMovements();
  },

  /* REGISTRAR MOVIMIENTO */

  registerMovement(draft: MovementDraft) {
    return productRepository.registerMovement(draft);
  },

  /* =====================================
     ESTADÍSTICAS DEL DASHBOARD
  ===================================== */

  getDashboard() {

    const products = productRepository.list();

    const recentProducts = [...products]
      .sort(
        (first, second) =>
          Date.parse(second.createdAt) -
          Date.parse(first.createdAt)
      )
      .slice(0, 5);

    const stockAlerts = products
      .filter(
        (product) =>
          product.stock <= LOW_STOCK_LIMIT
      )
      .sort(
        (first, second) =>
          first.stock - second.stock
      );

    return {

      totalProducts: products.length,

      availableProducts: products.filter(
        (product) => product.stock > 0
      ).length,

      outOfStockProducts: products.filter(
        (product) => product.stock <= 0
      ).length,

      featuredProducts: products.filter(
        (product) =>
          product.featured &&
          product.published
      ).length,

      publishedProducts: products.filter(
        (product) => product.published
      ).length,

      recentProducts,

      stockAlerts,

    };
  },

};