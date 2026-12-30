import { useState } from 'react';

import { Dialog } from 'primereact/dialog';

import { inventoryService } from '../../../services/inventory.service';

import type { Product } from '../../../types/product';

import './delete-product-dialog.css';

/* =====================================
   PROPIEDADES DEL DIÁLOGO
===================================== */

interface DeleteProductDialogProps {

  product: Product;

  onHide: () => void;

  onDeleted: (productId: string) => void;

}

/* =====================================
   DIÁLOGO DE ELIMINACIÓN
===================================== */

export default function DeleteProductDialog({
  product,
  onHide,
  onDeleted,
}: DeleteProductDialogProps) {

  const [error, setError] = useState('');

  const hasStock = product.stock > 0;

  const productImage = product.images[0];

  /* =====================================
     CONFIRMAR ELIMINACIÓN
  ===================================== */

  function handleDelete() {

    setError('');

    try {

      const currentProduct = inventoryService.getById(
        product.id
      );

      /* VALIDAR EXISTENCIA */

      if (!currentProduct) {

        throw new Error(
          'El producto ya no se encuentra disponible.'
        );

      }

      /* VALIDAR EXISTENCIAS */

      if (currentProduct.stock > 0) {

        throw new Error(
          'No puedes eliminar un producto que todavía tiene existencias.'
        );

      }

      /* ELIMINACIÓN LÓGICA */

      inventoryService.delete(product.id);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'No fue posible eliminar el producto.'
      );

      return;

    }

    /* NOTIFICAR ELIMINACIÓN */

    onDeleted(product.id);

  }

  /* =====================================
     CONTENIDO DEL DIÁLOGO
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

      header="Eliminar producto"

      className="gm-delete-product-dialog"

      maskClassName="gm-delete-product-mask"

      style={{
        width: 'min(460px, calc(100vw - 24px))',
      }}

      onHide={onHide}

    >

      <div className="delete-product-content">

        {/* ICONO DE ELIMINACIÓN */}

        <div className="delete-product-icon">

          <i
            className="pi pi-trash"
            aria-hidden="true"
          />

        </div>

        {/* ENCABEZADO */}

        <div className="delete-product-heading">

          <h2>

            {hasStock
              ? 'Producto con existencias'
              : '¿Estás seguro?'}

          </h2>

          <p>

            {hasStock
              ? 'Este producto todavía tiene mercancía registrada en el inventario.'
              : 'Estás a punto de eliminar el siguiente producto:'}

          </p>

        </div>

        {/* INFORMACIÓN DEL PRODUCTO */}

        <div className="delete-product-preview">

          <div className="delete-product-image">

            {productImage ? (

              <img

                src={productImage.url}

                alt={
                  productImage.alt ||
                  product.name
                }

              />

            ) : (

              <i
                className="pi pi-box"
                aria-hidden="true"
              />

            )}

          </div>

          <div className="delete-product-info">

            <strong>
              {product.name}
            </strong>

            <span>
              SKU: {product.sku}
            </span>

            <span>
              Existencias: {product.stock}{' '}
              {product.stock === 1
                ? 'unidad'
                : 'unidades'}
            </span>

          </div>

        </div>

        {/* ADVERTENCIA DE EXISTENCIAS */}

        {hasStock ? (

          <div
            className="delete-product-warning"
            role="alert"
          >

            <i
              className="pi pi-exclamation-triangle"
              aria-hidden="true"
            />

            <div>

              <strong>
                No es posible eliminar este producto.
              </strong>

              <p>

                Si únicamente deseas retirarlo del
                catálogo público, puedes despublicarlo
                desde el formulario de edición.

                Las existencias deben mantenerse
                actualizadas de acuerdo con el
                inventario físico.

              </p>

            </div>

          </div>

        ) : (

          <div className="delete-product-notice">

            <i
              className="pi pi-info-circle"
              aria-hidden="true"
            />

            <p>

              El producto dejará de aparecer en el
              catálogo y en los listados activos.

              Su información y su historial de
              movimientos se conservarán.

            </p>

          </div>

        )}

        {/* MENSAJE DE ERROR */}

        {error && (

          <div
            className="delete-product-error"
            role="alert"
          >

            <i
              className="pi pi-exclamation-circle"
              aria-hidden="true"
            />

            <span>
              {error}
            </span>

          </div>

        )}

        {/* BOTONES DE ACCIÓN */}

        <div className="delete-product-actions">

          <button

            type="button"

            className="delete-product-cancel"

            onClick={onHide}

            autoFocus

          >

            <i
              className="pi pi-times"
              aria-hidden="true"
            />

            Cancelar

          </button>

          <button

            type="button"

            className="delete-product-confirm"

            disabled={hasStock}

            onClick={handleDelete}

          >

            <i
              className="pi pi-trash"
              aria-hidden="true"
            />

            Eliminar

          </button>

        </div>

      </div>

    </Dialog>

  );

}