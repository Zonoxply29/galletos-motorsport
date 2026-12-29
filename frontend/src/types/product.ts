import type { productCategories } from '../config/catalog';

/* =====================================
   CATEGORÍAS DE PRODUCTOS
===================================== */

export type ProductCategory =
  (typeof productCategories)[number]['id'];

/* =====================================
   VEHÍCULOS DINÁMICOS
===================================== */

export type VehicleCategory = string;

/* =====================================
   CONDICIÓN DEL PRODUCTO
===================================== */

export type ProductCondition =
  | 'new'
  | 'used'
  | 'refurbished';

/* =====================================
   MODALIDADES DE PRECIO
===================================== */

export type ProductPrice =
  | {
      mode: 'public';
      amount: number;
    }
  | {
      mode: 'quote';
    };

/* =====================================
   IMÁGENES DEL PRODUCTO
===================================== */

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
}

/* =====================================
   MODELO DEL PRODUCTO
===================================== */

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  brand: string;
  category: ProductCategory;
  vehicles: VehicleCategory[];
  condition: ProductCondition;
  price: ProductPrice;
  stock: number;
  images: ProductImage[];
  featured: boolean;
  published: boolean;
  createdAt: string;

  /* ELIMINACIÓN LÓGICA */

  deletedAt?: string | null;
}

/* =====================================
   REGISTRO Y EDICIÓN DE PRODUCTOS
===================================== */

export type ProductDraft = Omit<
  Product,
  'id' | 'slug' | 'createdAt' | 'deletedAt'
>;