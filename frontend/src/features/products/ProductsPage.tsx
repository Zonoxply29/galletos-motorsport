import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';

import {
  inventoryService,
  LOW_STOCK_LIMIT,
} from '../../services/inventory.service';

import { productLabels } from '../../services/product.service';
import { productCategories } from '../../config/catalog';

import { getProductPrice } from '../products/productPresentation';

import DeleteProductDialog from './components/DeleteProductDialog';
import DeletedProductsDialog from './components/DeletedProductsDialog';

import type { Product } from '../../types/product';

import '../inventory/inventory.css';

/* =====================================
   OPCIONES DE FILTROS
===================================== */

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

const stockOptions = [
  { label: 'Todas las existencias', value: 'all' },
  { label: 'Con existencias', value: 'available' },
  { label: 'Stock bajo', value: 'low' },
  { label: 'Agotados', value: 'out' },
];

const statusOptions = [
  { label: 'Todos los estados', value: 'all' },
  { label: 'Publicados', value: 'published' },
  { label: 'Ocultos', value: 'hidden' },
];

/* =====================================
   NORMALIZAR BÚSQUEDA
===================================== */

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/* =====================================
   PÁGINA DE PRODUCTOS
===================================== */

export default function ProductsPage() {

  /* FILTROS */

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [stock, setStock] = useState('all');
  const [status, setStatus] = useState('all');

  /* PAGINACIÓN */

  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(5);

  /* PRODUCTO SELECCIONADO PARA ELIMINAR */

  const [productToDelete, setProductToDelete] =
    useState<Product | null>(null);

  /* HISTORIAL DE PRODUCTOS ELIMINADOS */

  const [historyVisible, setHistoryVisible] =
    useState(false);

  /* ACTUALIZACIÓN DEL LISTADO */

  const [, setProductsRevision] = useState(0);

  /* NOTIFICACIONES */

  const toast = useRef<Toast>(null);

  /* PRODUCTOS ACTIVOS */

  const products = inventoryService.list();

  /* CONTADOR DE PRODUCTOS ELIMINADOS */

  const deletedProductsCount =
    inventoryService.listDeleted().length;

  /* =====================================
     APLICAR FILTROS
  ===================================== */

  const filteredProducts = products.filter((product) => {

    const searchableText = normalizeText(
      [
        product.name,
        product.sku,
        product.brand,
        productLabels.category(product.category),
        ...product.vehicles.map(productLabels.vehicle),
      ].join(' ')
    );

    const matchesSearch = searchableText.includes(
      normalizeText(search)
    );

    const matchesCategory =
      category === 'all' ||
      product.category === category;

    const matchesStock =
      stock === 'all' ||
      (stock === 'available' && product.stock > 0) ||
      (
        stock === 'low' &&
        product.stock > 0 &&
        product.stock <= LOW_STOCK_LIMIT
      ) ||
      (stock === 'out' && product.stock <= 0);

    const matchesStatus =
      status === 'all' ||
      (status === 'published' && product.published) ||
      (status === 'hidden' && !product.published);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStock &&
      matchesStatus
    );
  });

  /* =====================================
     LIMPIAR FILTROS
  ===================================== */

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setStock('all');
    setStatus('all');
    setFirst(0);
  };

  /* =====================================
     ACTUALIZAR PRODUCTOS
  ===================================== */

  const refreshProducts = () => {

    setProductsRevision(
      (currentRevision) => currentRevision + 1
    );

  };

  /* =====================================
     ABRIR DIÁLOGO DE ELIMINACIÓN
  ===================================== */

  const openDeleteDialog = (product: Product) => {

    setProductToDelete(product);

  };

  /* =====================================
     CERRAR DIÁLOGO DE ELIMINACIÓN
  ===================================== */

  const closeDeleteDialog = () => {

    setProductToDelete(null);

  };

  /* =====================================
     ABRIR HISTORIAL DE ELIMINADOS
  ===================================== */

  const openHistoryDialog = () => {

    setHistoryVisible(true);

  };

  /* =====================================
     CERRAR HISTORIAL DE ELIMINADOS
  ===================================== */

  const closeHistoryDialog = () => {

    setHistoryVisible(false);

  };

  /* =====================================
     PRODUCTO ELIMINADO CORRECTAMENTE
  ===================================== */

  const handleProductDeleted = (productId: string) => {

    const deletedProduct = products.find(
      (product) => product.id === productId
    );

    /* CALCULAR PRODUCTOS RESTANTES */

    const remainingProducts = filteredProducts.filter(
      (product) => product.id !== productId
    );

    /* AJUSTAR PAGINACIÓN */

    const lastPageFirst =
      remainingProducts.length > 0
        ? Math.floor(
            (remainingProducts.length - 1) / rows
          ) * rows
        : 0;

    setFirst((currentFirst) =>
      Math.min(currentFirst, lastPageFirst)
    );

    /* CERRAR DIÁLOGO Y ACTUALIZAR LISTADO */

    setProductToDelete(null);

    refreshProducts();

    /* MOSTRAR NOTIFICACIÓN */

    toast.current?.show({
      severity: 'success',

      summary: 'Producto eliminado',

      detail: deletedProduct
        ? `${deletedProduct.name} fue eliminado correctamente.`
        : 'El producto fue eliminado correctamente.',

      life: 4000,
    });

  };

  /* =====================================
     PRODUCTO RESTAURADO CORRECTAMENTE
  ===================================== */

  const handleProductRestored = (product: Product) => {

    /* ACTUALIZAR LISTADO Y CONTADOR */

    refreshProducts();

    /* MOSTRAR NOTIFICACIÓN */

    toast.current?.show({

      severity: 'success',

      summary: 'Producto restaurado',

      detail:
        `${product.name} fue restaurado como producto despublicado.`,

      life: 4000,

    });

  };

  /* =====================================
     PLANTILLAS DE PRODUCTOS
  ===================================== */

  const productTemplate = (product: Product) => (
    <div className="inventory-product">

      {product.images[0] ? (
        <img
          src={product.images[0].url}
          alt={product.images[0].alt}
        />
      ) : (
        <div className="inventory-no-image">
          <i
            className="pi pi-image"
            aria-hidden="true"
          />
        </div>
      )}

      <div>
        <strong>{product.name}</strong>
        <span>{product.sku}</span>
      </div>

    </div>
  );

  const priceTemplate = (product: Product) => (
    <strong className="inventory-price">
      {getProductPrice(product).value}
    </strong>
  );

  const stockTemplate = (product: Product) => (
    <Tag
      value={`${product.stock} piezas`}
      severity={
        product.stock <= 0
          ? 'danger'
          : product.stock <= LOW_STOCK_LIMIT
            ? 'warning'
            : 'success'
      }
    />
  );

  const statusTemplate = (product: Product) => (
    <Tag
      value={
        product.published ? 'Publicado' : 'Oculto'
      }
      severity={
        product.published ? 'success' : 'secondary'
      }
    />
  );

  const featuredTemplate = (product: Product) => (
    <span className="inventory-featured">

      <i
        className={
          product.featured
            ? 'pi pi-star-fill'
            : 'pi pi-star'
        }
        aria-hidden="true"
      />

      {product.featured ? 'Sí' : 'No'}

    </span>
  );

  /* =====================================
     ACCIONES DE PRODUCTOS
  ===================================== */

  const actionsTemplate = (product: Product) => (

    <div className="inventory-product-actions">

      {/* EDITAR PRODUCTO */}

      <Link
        to={`/admin/productos/${product.id}/editar`}
        className="inventory-edit-button"
        aria-label={`Editar ${product.name}`}
        title="Editar producto"
      >

        <i
          className="pi pi-pencil"
          aria-hidden="true"
        />

        <span className="inventory-edit-label">
          Editar producto
        </span>

      </Link>

      {/* ELIMINAR PRODUCTO */}

      <button
        type="button"
        className="inventory-delete-button"
        aria-label={`Eliminar ${product.name}`}
        title="Eliminar producto"
        onClick={() => openDeleteDialog(product)}
      >

        <i
          className="pi pi-trash"
          aria-hidden="true"
        />

        <span className="inventory-delete-label">
          Eliminar producto
        </span>

      </button>

    </div>

  );

  /* =====================================
     CONTENIDO DE LA PÁGINA
  ===================================== */

  return (
    <div className="inventory-page">

      {/* NOTIFICACIONES */}

      <Toast
        ref={toast}
        position="top-right"
        className="gm-products-toast"
      />

      {/* ENCABEZADO */}

      <div className="inventory-header">

        <div>

          <h1>Productos</h1>

          <p>
            Administra los productos de tu catálogo.
          </p>

        </div>

        {/* ACCIONES DEL ENCABEZADO */}

        <div className="products-header-actions">

          {/* HISTORIAL DE ELIMINADOS */}

          <button

            type="button"

            className="products-history-button"

            onClick={openHistoryDialog}

            aria-haspopup="dialog"

          >

            <i

              className="pi pi-history"

              aria-hidden="true"

            />

            <span>

              Historial de eliminados

            </span>

            <span

              className="products-history-count"

              aria-label={`${deletedProductsCount} productos eliminados`}

            >

              {deletedProductsCount}

            </span>

          </button>

          {/* NUEVO PRODUCTO */}

          <Link
            to="/admin/productos/nuevo"
            className="inventory-primary-button"
          >

            <i
              className="pi pi-plus"
              aria-hidden="true"
            />

            Nuevo producto

          </Link>

        </div>

      </div>

      {/* FILTROS */}

      <section className="inventory-filters">

        <div className="inventory-filter">

          <label htmlFor="inventory-search">
            Buscar producto
          </label>

          <InputText
            id="inventory-search"
            value={search}
            placeholder="Nombre, SKU o marca..."
            onChange={(event) => {
              setSearch(event.target.value);
              setFirst(0);
            }}
          />

        </div>

        <div className="inventory-filter">

          <label htmlFor="inventory-category">
            Categoría
          </label>

          <Dropdown
            inputId="inventory-category"
            value={category}
            options={categoryOptions}
            panelClassName="gm-product-dropdown-panel"
            onChange={(event) => {
              setCategory(event.value);
              setFirst(0);
            }}
          />

        </div>

        <div className="inventory-filter">

          <label htmlFor="inventory-stock">
            Existencias
          </label>

          <Dropdown
            inputId="inventory-stock"
            value={stock}
            options={stockOptions}
            panelClassName="gm-product-dropdown-panel"
            onChange={(event) => {
              setStock(event.value);
              setFirst(0);
            }}
          />

        </div>

        <div className="inventory-filter">

          <label htmlFor="inventory-status">
            Publicación
          </label>

          <Dropdown
            inputId="inventory-status"
            value={status}
            options={statusOptions}
            panelClassName="gm-product-dropdown-panel"
            onChange={(event) => {
              setStatus(event.value);
              setFirst(0);
            }}
          />

        </div>

      </section>

      {/* RESULTADOS */}

      <div className="inventory-results">

        <span>
          {filteredProducts.length} de {products.length}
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

      {/* TABLA RESPONSIVA */}

      <section className="inventory-table-panel">

        <DataTable
          value={filteredProducts}
          dataKey="id"
          paginator
          first={first}
          rows={rows}
          rowsPerPageOptions={[5, 10, 20]}
          onPage={(event) => {
            setFirst(event.first);
            setRows(event.rows);
          }}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="{first} - {last} de {totalRecords}"
          emptyMessage="No se encontraron productos."
          className="inventory-table"
          responsiveLayout="stack"
          breakpoint="1360px"
          tableStyle={{
            minWidth: '1000px',
          }}
        >

          <Column
            field="name"
            header="Producto"
            body={productTemplate}
            sortable
          />

          <Column
            header="Categoría"
            body={(product: Product) =>
              productLabels.category(product.category)
            }
          />

          <Column
            header="Precio"
            body={priceTemplate}
          />

          <Column
            field="stock"
            header="Stock"
            body={stockTemplate}
            sortable
          />

          <Column
            header="Publicación"
            body={statusTemplate}
          />

          <Column
            header="Destacado"
            body={featuredTemplate}
          />

          <Column
            header="Acciones"
            body={actionsTemplate}
          />

        </DataTable>

      </section>

      {/* =====================================
          DIÁLOGO DE ELIMINACIÓN
      ===================================== */}

      {productToDelete && (

        <DeleteProductDialog

          key={productToDelete.id}

          product={productToDelete}

          onHide={closeDeleteDialog}

          onDeleted={handleProductDeleted}

        />

      )}

      {/* =====================================
          HISTORIAL DE PRODUCTOS ELIMINADOS
      ===================================== */}

      {historyVisible && (

        <DeletedProductsDialog

          onHide={closeHistoryDialog}

          onRestored={handleProductRestored}

        />

      )}

    </div>
  );
}