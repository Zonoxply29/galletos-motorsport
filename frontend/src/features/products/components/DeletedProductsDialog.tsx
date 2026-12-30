import { useState } from 'react';

import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';

import { inventoryService } from '../../../services/inventory.service';
import { productLabels } from '../../../services/product.service';

import type { Product } from '../../../types/product';

import './deleted-products-dialog.css';

/* =====================================
   PROPIEDADES DEL COMPONENTE
===================================== */

interface DeletedProductsDialogProps {

  onHide: () => void;

  onRestored: (product: Product) => void;

}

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
   FORMATEAR FECHA
===================================== */

function formatDate(value?: string | null): string {

  if (!value) {
    return 'Sin registro';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }

  return date.toLocaleDateString('es-MX', {

    day: '2-digit',

    month: '2-digit',

    year: 'numeric',

  });

}

/* =====================================
   FORMATEAR HORA
===================================== */

function formatTime(value?: string | null): string {

  if (!value) {
    return 'Sin registro';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Hora no disponible';
  }

  return date.toLocaleTimeString('es-MX', {

    hour: '2-digit',

    minute: '2-digit',

    second: '2-digit',

    hour12: true,

  });

}

/* =====================================
   FECHA LOCAL PARA FILTROS
===================================== */

function getLocalDate(value?: string | null): string {

  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;

}

/* =====================================
   FORMATEAR PRECIO
===================================== */

function formatPrice(product: Product): string {

  if (product.price.mode === 'quote') {

    return 'Por cotizar';

  }

  return new Intl.NumberFormat('es-MX', {

    style: 'currency',

    currency: 'MXN',

  }).format(product.price.amount);

}

/* =====================================
   HISTORIAL DE PRODUCTOS ELIMINADOS
===================================== */

export default function DeletedProductsDialog({

  onHide,

  onRestored,

}: DeletedProductsDialogProps) {

  /* =====================================
     ESTADOS
  ===================================== */

  const [products, setProducts] = useState<Product[]>(

    () => inventoryService.listDeleted()

  );

  const [search, setSearch] = useState('');

  const [dateFrom, setDateFrom] = useState('');

  const [dateTo, setDateTo] = useState('');

  const [expandedProductId, setExpandedProductId] =
    useState<string | null>(null);

  const [productToRestore, setProductToRestore] =
    useState<Product | null>(null);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  /* =====================================
     VALIDAR RANGO DE FECHAS
  ===================================== */

  const invalidDateRange = Boolean(

    dateFrom &&
    dateTo &&
    dateFrom > dateTo

  );

  /* =====================================
     FILTRAR PRODUCTOS
  ===================================== */

  const filteredProducts = products.filter((product) => {

    if (invalidDateRange) {

      return false;

    }

    const searchableText = normalize([

      product.name,

      product.sku,

      product.brand,

      product.description,

      productLabels.category(product.category),

      ...product.vehicles.map(productLabels.vehicle),

    ].join(' '));

    const matchesSearch = searchableText.includes(

      normalize(search)

    );

    const deletedDate = getLocalDate(

      product.deletedAt

    );

    const matchesDateFrom =

      !dateFrom ||
      (Boolean(deletedDate) && deletedDate >= dateFrom);

    const matchesDateTo =

      !dateTo ||
      (Boolean(deletedDate) && deletedDate <= dateTo);

    return (

      matchesSearch &&
      matchesDateFrom &&
      matchesDateTo

    );

  });

  /* =====================================
     LIMPIAR FILTROS
  ===================================== */

  function clearFilters() {

    setSearch('');

    setDateFrom('');

    setDateTo('');

  }

  /* =====================================
     MOSTRAR U OCULTAR DETALLES
  ===================================== */

  function toggleDetails(productId: string) {

    setExpandedProductId((currentId) =>

      currentId === productId

        ? null

        : productId

    );

  }

  /* =====================================
     SOLICITAR RESTAURACIÓN
  ===================================== */

  function requestRestore(product: Product) {

    setError('');

    setSuccess('');

    setProductToRestore(product);

  }

  /* =====================================
     CANCELAR RESTAURACIÓN
  ===================================== */

  function cancelRestore() {

    setProductToRestore(null);

    setError('');

  }

  /* =====================================
     CONFIRMAR RESTAURACIÓN
  ===================================== */

  function handleRestore() {

    if (!productToRestore) {

      return;

    }

    setError('');

    setSuccess('');

    let restoredProduct: Product;

    try {

      restoredProduct = inventoryService.restore(

        productToRestore.id

      );

    } catch (error) {

      setError(

        error instanceof Error

          ? error.message

          : 'No fue posible restaurar el producto.'

      );

      return;

    }

    /* ACTUALIZAR HISTORIAL */

    setProducts((currentProducts) =>

      currentProducts.filter(

        (product) =>
          product.id !== restoredProduct.id

      )

    );

    /* CERRAR CONFIRMACIÓN */

    setProductToRestore(null);

    setExpandedProductId(null);

    /* MOSTRAR MENSAJE */

    setSuccess(

      `${restoredProduct.name} fue restaurado correctamente.`

    );

    /* NOTIFICAR AL LISTADO PRINCIPAL */

    onRestored(restoredProduct);

  }

  /* =====================================
     CERRAR HISTORIAL
  ===================================== */

  function handleHide() {

    if (productToRestore) {

      cancelRestore();

      return;

    }

    onHide();

  }

  /* =====================================
     INTERFAZ
  ===================================== */

  return (

    <Dialog

      visible

      modal

      blockScroll

      draggable={false}

      resizable={false}

      dismissableMask={false}

      closeOnEscape

      header="Historial de productos eliminados"

      className="gm-deleted-products-dialog"

      maskClassName="gm-deleted-products-mask"

      style={{
        width: 'min(960px, calc(100vw - 24px))',
      }}

      onHide={handleHide}

    >

      <div className="deleted-products-content">

        {/* =====================================
            ENCABEZADO
        ===================================== */}

        <div className="deleted-products-intro">

          <div className="deleted-products-intro-icon">

            <i

              className="pi pi-history"

              aria-hidden="true"

            />

          </div>

          <div>

            <h2>Historial de eliminados</h2>

            <p>

              Consulta la información de los productos
              eliminados y recupéralos cuando sea necesario.

            </p>

          </div>

        </div>

        {/* =====================================
            INDICADORES
        ===================================== */}

        <div className="deleted-products-metrics">

          <div className="deleted-products-metric">

            <span>Productos eliminados</span>

            <strong>{products.length}</strong>

          </div>

          <div className="deleted-products-metric">

            <span>Resultados encontrados</span>

            <strong>{filteredProducts.length}</strong>

          </div>

        </div>

        {/* =====================================
            FILTROS
        ===================================== */}

        <div className="deleted-products-filters">

          <div className="deleted-products-filter">

            <label htmlFor="deleted-products-search">

              Buscar producto

            </label>

            <div className="deleted-products-search">

              <i

                className="pi pi-search"

                aria-hidden="true"

              />

              <InputText

                id="deleted-products-search"

                value={search}

                onChange={(event) =>

                  setSearch(event.target.value)

                }

                placeholder="Nombre, SKU o marca..."

              />

            </div>

          </div>

          <div className="deleted-products-filter">

            <label htmlFor="deleted-products-from">

              Desde

            </label>

            <input

              id="deleted-products-from"

              type="date"

              value={dateFrom}

              onChange={(event) =>

                setDateFrom(event.target.value)

              }

            />

          </div>

          <div className="deleted-products-filter">

            <label htmlFor="deleted-products-to">

              Hasta

            </label>

            <input

              id="deleted-products-to"

              type="date"

              value={dateTo}

              onChange={(event) =>

                setDateTo(event.target.value)

              }

            />

          </div>

          <button

            type="button"

            className="deleted-products-clear"

            onClick={clearFilters}

          >

            <i

              className="pi pi-filter-slash"

              aria-hidden="true"

            />

            Limpiar

          </button>

        </div>

        {/* =====================================
            VALIDACIÓN DE FECHAS
        ===================================== */}

        {invalidDateRange && (

          <div

            className="deleted-products-error"

            role="alert"

          >

            <i

              className="pi pi-exclamation-circle"

              aria-hidden="true"

            />

            La fecha inicial no puede ser posterior
            a la fecha final.

          </div>

        )}

        {/* =====================================
            MENSAJE DE ÉXITO
        ===================================== */}

        {success && (

          <div

            className="deleted-products-success"

            role="status"

          >

            <i

              className="pi pi-check-circle"

              aria-hidden="true"

            />

            <span>{success}</span>

          </div>

        )}

        {/* =====================================
            LISTADO DE PRODUCTOS
        ===================================== */}

        <div className="deleted-products-list">

          {filteredProducts.map((product) => {

            const image = product.images[0];

            const isExpanded =

              expandedProductId === product.id;

            const isConfirming =

              productToRestore?.id === product.id;

            return (

              <article

                key={product.id}

                className="deleted-product-card"

              >

                {/* INFORMACIÓN PRINCIPAL */}

                <div className="deleted-product-header">

                  <div className="deleted-product-image">

                    {image ? (

                      <img

                        src={image.url}

                        alt={image.alt || product.name}

                        loading="lazy"

                      />

                    ) : (

                      <i

                        className="pi pi-box"

                        aria-hidden="true"

                      />

                    )}

                  </div>

                  <div className="deleted-product-title">

                    <h3>{product.name}</h3>

                    <span>SKU: {product.sku}</span>

                    <span>{product.brand}</span>

                  </div>

                  <span className="deleted-product-status">

                    <i

                      className="pi pi-trash"

                      aria-hidden="true"

                    />

                    Eliminado

                  </span>

                </div>

                {/* DATOS DEL PRODUCTO */}

                <div className="deleted-product-data">

                  <div>

                    <span>Fecha de eliminación</span>

                    <strong>

                      {formatDate(product.deletedAt)}

                    </strong>

                  </div>

                  <div>

                    <span>Hora de eliminación</span>

                    <strong>

                      {formatTime(product.deletedAt)}

                    </strong>

                  </div>

                  <div>

                    <span>Último precio</span>

                    <strong className="deleted-product-price">

                      {formatPrice(product)}

                    </strong>

                  </div>

                  <div>

                    <span>Últimas existencias</span>

                    <strong>

                      {product.stock} unidades

                    </strong>

                  </div>

                </div>

                {/* DETALLES ADICIONALES */}

                {isExpanded && (

                  <div className="deleted-product-details">

                    <div className="deleted-product-details-grid">

                      <div>

                        <span>Categoría</span>

                        <strong>

                          {productLabels.category(
                            product.category
                          )}

                        </strong>

                      </div>

                      <div>

                        <span>Fecha de creación</span>

                        <strong>

                          {formatDate(product.createdAt)}

                        </strong>

                      </div>

                      <div>

                        <span>Condición</span>

                        <strong>

                          {product.condition === 'new'

                            ? 'Nuevo'

                            : product.condition === 'used'

                              ? 'Usado'

                              : 'Reacondicionado'}

                        </strong>

                      </div>

                      <div>

                        <span>Vehículos compatibles</span>

                        <strong>

                          {product.vehicles
                            .map(productLabels.vehicle)
                            .join(', ') || 'Sin registro'}

                        </strong>

                      </div>

                    </div>

                    <div className="deleted-product-description">

                      <span>Descripción</span>

                      <p>{product.description}</p>

                    </div>

                    {product.images.length > 0 && (

                      <div className="deleted-product-gallery">

                        {product.images.map((item) => (

                          <img

                            key={item.id}

                            src={item.url}

                            alt={item.alt || product.name}

                            loading="lazy"

                          />

                        ))}

                      </div>

                    )}

                  </div>

                )}

                {/* CONFIRMAR RESTAURACIÓN */}

                {isConfirming ? (

                  <div className="deleted-product-confirmation">

                    <div className="deleted-product-confirmation-text">

                      <i

                        className="pi pi-exclamation-triangle"

                        aria-hidden="true"

                      />

                      <div>

                        <strong>

                          ¿Deseas restaurar este producto?

                        </strong>

                        <p>

                          Regresará al listado administrativo
                          como despublicado y conservará su
                          SKU, información e historial de
                          movimientos.

                        </p>

                      </div>

                    </div>

                    {error && (

                      <div

                        className="deleted-products-error"

                        role="alert"

                      >

                        {error}

                      </div>

                    )}

                    <div className="deleted-product-actions">

                      <button

                        type="button"

                        className="deleted-product-details-button"

                        onClick={cancelRestore}

                      >

                        <i

                          className="pi pi-times"

                          aria-hidden="true"

                        />

                        Cancelar

                      </button>

                      <button

                        type="button"

                        className="deleted-product-restore-confirm"

                        onClick={handleRestore}

                      >

                        <i

                          className="pi pi-check"

                          aria-hidden="true"

                        />

                        Confirmar restauración

                      </button>

                    </div>

                  </div>

                ) : (

                  <div className="deleted-product-actions">

                    <button

                      type="button"

                      className="deleted-product-details-button"

                      aria-expanded={isExpanded}

                      onClick={() =>

                        toggleDetails(product.id)

                      }

                    >

                      <i

                        className={

                          isExpanded

                            ? 'pi pi-eye-slash'

                            : 'pi pi-eye'

                        }

                        aria-hidden="true"

                      />

                      {isExpanded

                        ? 'Ocultar detalles'

                        : 'Ver detalles'}

                    </button>

                    <button

                      type="button"

                      className="deleted-product-restore-button"

                      disabled={productToRestore !== null}

                      onClick={() =>

                        requestRestore(product)

                      }

                    >

                      <i

                        className="pi pi-refresh"

                        aria-hidden="true"

                      />

                      Restaurar producto

                    </button>

                  </div>

                )}

              </article>

            );

          })}

        </div>

        {/* =====================================
            HISTORIAL VACÍO
        ===================================== */}

        {filteredProducts.length === 0 && (

          <div className="deleted-products-empty">

            <i

              className="pi pi-inbox"

              aria-hidden="true"

            />

            <h3>

              {products.length === 0

                ? 'No hay productos eliminados'

                : 'No se encontraron resultados'}

            </h3>

            <p>

              {products.length === 0

                ? 'Los productos que elimines aparecerán en esta sección.'

                : 'Intenta modificar los filtros de búsqueda.'}

            </p>

          </div>

        )}

        {/* =====================================
            INFORMACIÓN DEL HISTORIAL
        ===================================== */}

        <div className="deleted-products-notice">

          <i

            className="pi pi-info-circle"

            aria-hidden="true"

          />

          <p>

            Los productos eliminados conservan su información
            y movimientos de inventario. Al restaurarlos,
            permanecerán despublicados hasta que decidas
            publicarlos nuevamente.

          </p>

        </div>

        {/* =====================================
            PIE DEL DIÁLOGO
        ===================================== */}

        <div className="deleted-products-footer">

          <button

            type="button"

            className="deleted-products-close"

            onClick={handleHide}

          >

            <i

              className="pi pi-times"

              aria-hidden="true"

            />

            Cerrar historial

          </button>

        </div>

      </div>

    </Dialog>

  );

}