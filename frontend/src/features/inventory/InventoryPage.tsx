import { useState } from 'react';
import { Link } from 'react-router';

import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Tag } from 'primereact/tag';

import {
  inventoryService,
  LOW_STOCK_LIMIT,
} from '../../services/inventory.service';

import { productLabels } from '../../services/product.service';

import { productCategories } from '../../config/catalog';

import type { Product } from '../../types/product';

import EditStockDialog from './components/EditStockDialog';

import './inventory.css';
import './stock-control.css';
import './inventory-movements.css';

/* =====================================
   FILTROS
===================================== */

type StockFilter =
  | 'all'
  | 'available'
  | 'low'
  | 'out';

const categoryOptions = [

  {
    label: 'Todas las categorías',
    value: 'all',
  },

  ...productCategories.map((category) => ({
    label: category.name,
    value: category.id,
  })),

];

function normalize(value: string) {

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

}

/* =====================================
   ESTADO DE EXISTENCIAS
===================================== */

function getStockStatus(product: Product) {

  if (product.stock <= 0) {

    return {
      label: 'Agotado',
      severity: 'danger' as const,
    };

  }

  if (product.stock <= LOW_STOCK_LIMIT) {

    return {
      label: 'Stock bajo',
      severity: 'warning' as const,
    };

  }

  return {
    label: 'Disponible',
    severity: 'success' as const,
  };

}

/* =====================================
   PÁGINA DE INVENTARIO
===================================== */

export default function InventoryPage() {

  const [search, setSearch] = useState('');

  const [category, setCategory] = useState('all');

  const [stockFilter, setStockFilter] =
    useState<StockFilter>('all');

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [notice, setNotice] = useState('');

  const products = inventoryService.list();

  /* =====================================
     ESTADÍSTICAS
  ===================================== */

  const totalUnits = products.reduce(
    (sum, item) => sum + item.stock,
    0
  );

  const available = products.filter(
    (item) => item.stock > LOW_STOCK_LIMIT
  ).length;

  const low = products.filter(
    (item) =>
      item.stock > 0 &&
      item.stock <= LOW_STOCK_LIMIT
  ).length;

  const out = products.filter(
    (item) => item.stock <= 0
  ).length;

  const metrics = [

    {
      label: 'Piezas en existencia',
      value: totalUnits,
      filter: 'all' as const,
      icon: 'pi-box',
    },

    {
      label: 'Stock suficiente',
      value: available,
      filter: 'available' as const,
      icon: 'pi-check-circle',
    },

    {
      label: 'Stock bajo',
      value: low,
      filter: 'low' as const,
      icon: 'pi-exclamation-triangle',
    },

    {
      label: 'Agotados',
      value: out,
      filter: 'out' as const,
      icon: 'pi-times-circle',
    },

  ];

  /* =====================================
     PRODUCTOS FILTRADOS
  ===================================== */

  const visibleProducts = products.filter(
    (product) => {

      const text = normalize([

        product.name,

        product.sku,

        product.brand,

        productLabels.category(product.category),

        ...product.vehicles.map(productLabels.vehicle),

      ].join(' '));

      return (

        text.includes(normalize(search)) &&

        (
          category === 'all' ||
          product.category === category
        ) &&

        (
          stockFilter === 'all' ||

          (
            stockFilter === 'available' &&
            product.stock > LOW_STOCK_LIMIT
          ) ||

          (
            stockFilter === 'low' &&
            product.stock > 0 &&
            product.stock <= LOW_STOCK_LIMIT
          ) ||

          (
            stockFilter === 'out' &&
            product.stock <= 0
          )
        )

      );

    }

  ).sort(
    (a, b) =>
      a.stock - b.stock ||
      a.name.localeCompare(b.name, 'es')
  );

  /* =====================================
     LIMPIAR FILTROS
  ===================================== */

  function clearFilters() {

    setSearch('');

    setCategory('all');

    setStockFilter('all');

  }

  return (

    <div className="inventory-page stock-control-page">

      {/* ENCABEZADO */}

      <header className="inventory-header">

        <div>

          <h1>Inventario</h1>

          <p>
            Consulta y actualiza las existencias
            de tus productos.
          </p>

        </div>

      </header>

      {/* NOTIFICACIONES */}

      {notice && (

        <div
          className="movement-notice"
          role="status"
        >

          <i
            className="pi pi-check-circle"
            aria-hidden="true"
          />

          {notice}

          <button

            type="button"

            onClick={() => setNotice('')}

            aria-label="Cerrar aviso"

          >

            <i
              className="pi pi-times"
              aria-hidden="true"
            />

          </button>

        </div>

      )}

      {/* INDICADORES */}

      <section

        className="stock-control-metrics"

        aria-label="Resumen de existencias"

      >

        {metrics.map((metric) => (

          <button

            type="button"

            key={metric.filter}

            className={`stock-control-metric stock-control-metric--${metric.filter}${
              stockFilter === metric.filter
                ? ' is-selected'
                : ''
            }`}

            aria-pressed={
              stockFilter === metric.filter
            }

            onClick={() =>
              setStockFilter(metric.filter)
            }

          >

            <i

              className={`pi ${metric.icon}`}

              aria-hidden="true"

            />

            <span>{metric.label}</span>

            <strong>

              {metric.value.toLocaleString('es-MX')}

            </strong>

          </button>

        ))}

      </section>

      {/* EXISTENCIAS */}

      <section className="stock-control-panel">

        <div className="stock-control-heading">

          <div>

            <h2>Existencias por producto</h2>

            <p>
              Actualiza las cantidades cuando recibas
              mercancía o realices un conteo físico.
            </p>

          </div>

        </div>

        {/* FILTROS */}

        <div className="stock-control-filters">

          <div className="inventory-filter">

            <label htmlFor="stock-search">
              Buscar producto
            </label>

            <InputText

              id="stock-search"

              value={search}

              placeholder="Nombre, SKU o marca..."

              onChange={(event) =>
                setSearch(event.target.value)
              }

            />

          </div>

          <div className="inventory-filter">

            <label htmlFor="stock-category">
              Categoría
            </label>

            <Dropdown

              inputId="stock-category"

              value={category}

              options={categoryOptions}

              panelClassName="gm-product-dropdown-panel"

              onChange={(event) =>
                setCategory(event.value)
              }

            />

          </div>

        </div>

        {/* RESULTADOS */}

        <div className="inventory-results">

          <span aria-live="polite">

            {visibleProducts.length} de {products.length}
            {' productos'}

          </span>

          <button

            type="button"

            onClick={clearFilters}

          >

            <i
              className="pi pi-filter-slash"
              aria-hidden="true"
            />

            Limpiar filtros

          </button>

        </div>

        {/* LISTADO DE PRODUCTOS */}

        {visibleProducts.length ? (

          <div className="stock-control-list">

            {visibleProducts.map((product) => {

              const status = getStockStatus(product);

              return (

                <article

                  key={product.id}

                  className={`stock-control-item stock-control-item--${status.severity}`}

                >

                  {/* INFORMACIÓN DEL PRODUCTO */}

                  <div className="stock-control-product">

                    <div className="stock-control-photo">

                      {product.images[0] ? (

                        <img

                          src={product.images[0].url}

                          alt={product.images[0].alt}

                          loading="lazy"

                        />

                      ) : (

                        <i
                          className="pi pi-image"
                          aria-hidden="true"
                        />

                      )}

                    </div>

                    <div className="stock-control-product-info">

                      <strong>{product.name}</strong>

                      <span>

                        {product.sku} ·{' '}

                        {productLabels.category(
                          product.category
                        )}

                      </span>

                    </div>

                  </div>

                  {/* EXISTENCIAS */}

                  <div className="stock-control-quantity">

                    <span>Existencias</span>

                    <strong>

                      {product.stock.toLocaleString('es-MX')}

                    </strong>

                    <small>piezas</small>

                  </div>

                  {/* ESTADO */}

                  <Tag

                    value={status.label}

                    severity={status.severity}

                  />

                  {/* ACCIONES */}

                  <div className="stock-control-actions">

                    <button

                      type="button"

                      className="inventory-primary-button"

                      onClick={() => {

                        setNotice('');

                        setSelectedProduct(product);

                      }}

                      aria-label={`Editar existencias de ${product.name}`}

                    >

                      <i
                        className="pi pi-pencil"
                        aria-hidden="true"
                      />

                      Editar stock

                    </button>

                    <Link

                      className="stock-control-link"

                      to={`/admin/productos/${product.id}/editar`}

                      aria-label={`Consultar ficha de ${product.name}`}

                    >

                      Consultar ficha

                      <i
                        className="pi pi-arrow-up-right"
                        aria-hidden="true"
                      />

                    </Link>

                  </div>

                </article>

              );

            })}

          </div>

        ) : (

          <div className="stock-control-empty">

            <i
              className="pi pi-search"
              aria-hidden="true"
            />

            <strong>
              No se encontraron productos.
            </strong>

            <button

              type="button"

              onClick={clearFilters}

            >

              Ver todas las existencias

            </button>

          </div>

        )}

      </section>

      {/* DIÁLOGO DE EXISTENCIAS */}

      {selectedProduct && (

        <EditStockDialog

          key={selectedProduct.id}

          product={selectedProduct}

          onHide={() => setSelectedProduct(null)}

          onSaved={(newStock) => {

            setNotice(
              `Existencias de ${selectedProduct.name} actualizadas correctamente: ${newStock} piezas.`
            );

            setSelectedProduct(null);

          }}

        />

      )}

    </div>

  );

}