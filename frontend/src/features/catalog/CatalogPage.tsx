import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import {
  productCategories,
  vehicleCategories,
} from '../../config/catalog';

import { productService } from '../../services/product.service';

import ProductCard from '../products/components/ProductCard';

import type {
  Availability,
  SortOrder,
} from '../products/productQuery';

import './catalog.css';

/* =====================================
   CATÁLOGO PÚBLICO
===================================== */

export default function CatalogPage() {

  const [searchParams, setSearchParams] =
    useSearchParams();

  const [searchTerm, setSearchTerm] =
    useState('');

  const [sortOrder, setSortOrder] =
    useState<SortOrder>('featured');

  /* =====================================
     FILTROS SELECCIONADOS
  ===================================== */

  const selectedCategory =
    searchParams.get('categoria') ?? 'todos';

  const selectedVehicle =
    searchParams.get('vehiculo') ?? 'todos';

  const selectedBrand =
    searchParams.get('marca') ?? 'todos';

  const availabilityParam =
    searchParams.get('disponibilidad');

  const selectedAvailability: Availability =

    availabilityParam === 'available' ||
    availabilityParam === 'unavailable'

      ? availabilityParam

      : 'todos';

  /* =====================================
     VEHÍCULOS DISPONIBLES
  ===================================== */

  const availableVehicles =
    productService.getAvailableVehicles();

  const vehicleOptions = [

    ...vehicleCategories.map((vehicle) => ({

      id: vehicle.id,

      name: vehicle.name,

    })),

    ...availableVehicles

      .filter(
        (vehicle) =>
          !vehicleCategories.some(
            (original) => original.id === vehicle.id
          )
      )

      .map((vehicle) => ({

        id: vehicle.id,

        name: vehicle.name,

      })),

  ];

  /* =====================================
     MARCAS DISPONIBLES
  ===================================== */

  const brandOptions =
    productService.getAvailableBrands();

  /* =====================================
     PRODUCTOS FILTRADOS
  ===================================== */

  const visibleProducts = useMemo(

    () => productService.list({

      search: searchTerm,

      category: selectedCategory,

      vehicle: selectedVehicle,

      brand: selectedBrand,

      availability: selectedAvailability,

      sortOrder,

    }),

    [

      searchTerm,

      selectedCategory,

      selectedVehicle,

      selectedBrand,

      selectedAvailability,

      sortOrder,

    ]

  );

  /* =====================================
     ACTUALIZAR FILTROS EN LA URL
  ===================================== */

  const updateFilter = (

    key:
      | 'categoria'
      | 'vehiculo'
      | 'marca'
      | 'disponibilidad',

    value: string

  ) => {

    const nextParams =
      new URLSearchParams(searchParams);

    if (value === 'todos') {

      nextParams.delete(key);

    } else {

      nextParams.set(key, value);

    }

    setSearchParams(nextParams);

  };

  /* =====================================
     LIMPIAR FILTROS
  ===================================== */

  const clearFilters = () => {

    setSearchTerm('');

    setSortOrder('featured');

    setSearchParams({});

  };

  return (

    <section

      className="catalog-page"

      aria-label="Catálogo"

    >

      {/* ENCABEZADO DEL CATÁLOGO */}

      <header className="catalog-hero">

        <span className="catalog-eyebrow">

          GALLETO'S MOTORSPORT · CATÁLOGO

        </span>

        <h1>

          Encuentra tu

          <span> siguiente pieza.</span>

        </h1>

        <p>

          Explora productos para tu vehículo,
          revisa precios de referencia y
          consúltanos por la pieza que buscas.

        </p>

      </header>

      {/* CONTENIDO DEL CATÁLOGO */}

      <section

        className="catalog-content"

        aria-label="Catálogo de productos"

      >

        {/* AVISO DEL CATÁLOGO */}

        <div

          className="catalog-demo-notice"

          role="note"

        >

          <i

            className="pi pi-info-circle"

            aria-hidden="true"

          />

          <span>

            Catálogo de muestra: productos,
            ilustraciones, precios y existencias
            son referenciales.
            No se realizan compras en línea.

          </span>

        </div>

        {/* =====================================
            BARRA DE FILTROS
        ===================================== */}

        <div className="catalog-toolbar">

          {/* BUSCADOR */}

          <label className="catalog-search">

            <span className="sr-only">

              Buscar productos

            </span>

            <i

              className="pi pi-search"

              aria-hidden="true"

            />

            <input

              type="search"

              value={searchTerm}

              onChange={(event) =>
                setSearchTerm(event.target.value)
              }

              placeholder="Buscar pieza, marca, vehículo o SKU"

            />

          </label>

          {/* FILTRO POR CATEGORÍA */}

          <label className="catalog-select">

            <span className="sr-only">

              Filtrar por categoría

            </span>

            <select

              value={selectedCategory}

              onChange={(event) =>
                updateFilter(
                  'categoria',
                  event.target.value
                )
              }

            >

              <option value="todos">

                Todas las categorías

              </option>

              {productCategories.map((category) => (

                <option

                  key={category.id}

                  value={category.id}

                >

                  {category.name}

                </option>

              ))}

            </select>

          </label>

          {/* FILTRO DINÁMICO POR VEHÍCULO */}

          <label className="catalog-select">

            <span className="sr-only">

              Filtrar por vehículo

            </span>

            <select

              value={selectedVehicle}

              onChange={(event) =>
                updateFilter(
                  'vehiculo',
                  event.target.value
                )
              }

            >

              <option value="todos">

                Todos los vehículos

              </option>

              {/* CONSERVAR FILTRO DE URL NO DISPONIBLE */}

              {selectedVehicle !== 'todos' &&

                !vehicleOptions.some(
                  (vehicle) =>
                    vehicle.id === selectedVehicle
                ) && (

                  <option value={selectedVehicle}>

                    Vehículo no disponible

                  </option>

                )}

              {vehicleOptions.map((vehicle) => (

                <option

                  key={vehicle.id}

                  value={vehicle.id}

                >

                  {vehicle.name}

                </option>

              ))}

            </select>

          </label>

          {/* FILTRO DINÁMICO POR MARCA */}

          <label className="catalog-select">

            <span className="sr-only">

              Filtrar por marca

            </span>

            <select

              value={selectedBrand}

              onChange={(event) =>
                updateFilter(
                  'marca',
                  event.target.value
                )
              }

            >

              <option value="todos">

                Todas las marcas

              </option>

              {/* CONSERVAR FILTRO DE URL NO DISPONIBLE */}

              {selectedBrand !== 'todos' &&

                !brandOptions.some(
                  (brand) =>
                    brand.name === selectedBrand
                ) && (

                  <option value={selectedBrand}>

                    {selectedBrand}

                  </option>

                )}

              {brandOptions.map((brand) => (

                <option

                  key={brand.id}

                  value={brand.name}

                >

                  {brand.name}

                </option>

              ))}

            </select>

          </label>

          {/* FILTRO POR DISPONIBILIDAD */}

          <label className="catalog-select">

            <span className="sr-only">

              Filtrar por disponibilidad

            </span>

            <select

              value={selectedAvailability}

              onChange={(event) =>
                updateFilter(
                  'disponibilidad',
                  event.target.value
                )
              }

            >

              <option value="todos">

                Todas las existencias

              </option>

              <option value="available">

                Disponible

              </option>

              <option value="unavailable">

                Agotado

              </option>

            </select>

          </label>

          {/* ORDENAMIENTO */}

          <label className="catalog-select">

            <span className="sr-only">

              Ordenar productos

            </span>

            <select

              value={sortOrder}

              onChange={(event) => {

                const nextSortOrder =
                  event.target.value;

                if (

                  nextSortOrder === 'featured' ||

                  nextSortOrder === 'price-asc' ||

                  nextSortOrder === 'price-desc'

                ) {

                  setSortOrder(nextSortOrder);

                }

              }}

            >

              <option value="featured">

                Orden recomendado

              </option>

              <option value="price-asc">

                Precio: menor a mayor

              </option>

              <option value="price-desc">

                Precio: mayor a menor

              </option>

            </select>

          </label>

        </div>

        {/* =====================================
            RESULTADOS
        ===================================== */}

        <div className="catalog-results">

          <p aria-live="polite">

            {visibleProducts.length}{' '}

            {visibleProducts.length === 1

              ? 'producto'

              : 'productos'}

          </p>

          <button

            type="button"

            onClick={clearFilters}

          >

            Limpiar filtros

          </button>

        </div>

        {/* =====================================
            LISTADO DE PRODUCTOS
        ===================================== */}

        {visibleProducts.length > 0 ? (

          <div className="catalog-grid">

            {visibleProducts.map((product) => (

              <ProductCard

                key={product.id}

                product={product}

              />

            ))}

          </div>

        ) : (

          /* SIN RESULTADOS */

          <div className="catalog-empty">

            <i

              className="pi pi-search"

              aria-hidden="true"

            />

            <h2>

              No encontramos piezas con esos filtros

            </h2>

            <p>

              Prueba otra búsqueda o limpia
              los filtros para ver todo.

            </p>

            <button

              type="button"

              onClick={clearFilters}

            >

              Ver todo el catálogo

            </button>

          </div>

        )}

      </section>

    </section>

  );

}