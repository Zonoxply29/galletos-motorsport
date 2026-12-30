import { useState } from 'react';
import type { FormEvent } from 'react';

import { Dialog } from 'primereact/dialog';
import { InputNumber } from 'primereact/inputnumber';

import { inventoryService } from '../../../services/inventory.service';

import type { Product } from '../../../types/product';

interface EditStockDialogProps {
  product: Product;
  onHide: () => void;
  onSaved: (newStock: number) => void;
}

export default function EditStockDialog({
  product,
  onHide,
  onSaved,
}: EditStockDialogProps) {

  const [stock, setStock] =
    useState<number | null>(product.stock);

  const [confirming, setConfirming] =
    useState(false);

  const [error, setError] = useState('');

  const difference =
    stock !== null ? stock - product.stock : 0;

  /* =====================================
     VALIDAR EXISTENCIAS
  ===================================== */

  function review(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();

    setError('');

    if (
      stock === null ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {
      setError('Ingresa una cantidad válida de piezas.');
      return;
    }

    if (stock === product.stock) {
      setError('No has realizado cambios en las existencias.');
      return;
    }

    setConfirming(true);
  }

  /* =====================================
     GUARDAR EXISTENCIAS
  ===================================== */

  function save() {

    if (
      !confirming ||
      stock === null ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock === product.stock
    ) {
      return;
    }

    setError('');

    try {

      const movement = inventoryService.registerMovement({

        productId: product.id,

        type: 'adjustment',

        quantity: stock,

        expectedStock: product.stock,

        reason:
          difference > 0
            ? 'Incremento manual de existencias'
            : 'Reducción manual de existencias',

        notes: 'Actualización desde el panel de inventario.',

      });

      onSaved(movement.newStock);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible actualizar las existencias.'
      );

    }
  }

  return (

    <Dialog

      visible

      header={
        confirming
          ? 'Confirmar existencias'
          : 'Editar existencias'
      }

      onHide={onHide}

      modal
      blockScroll
      draggable={false}
      resizable={false}
      dismissableMask={false}

      className="gm-movement-dialog"
      maskClassName="gm-movement-mask"

      style={{
        width: 'min(480px, calc(100vw - 24px))',
      }}

    >

      {/* PRODUCTO SELECCIONADO */}

      <div className="movement-product">

        <strong>{product.name}</strong>

        <span>SKU: {product.sku}</span>

      </div>

      {!confirming ? (

        <form
          className="movement-form"
          onSubmit={review}
        >

          {/* EXISTENCIAS ACTUALES */}

          <div className="edit-stock-current">

            <span>Existencias actuales</span>

            <strong>{product.stock}</strong>

            <small>Piezas disponibles</small>

          </div>

          {/* NUEVAS EXISTENCIAS */}

          <div className="inventory-filter">

            <label htmlFor="edit-stock-quantity">
              Nueva cantidad de piezas *
            </label>

            <InputNumber

              inputId="edit-stock-quantity"

              value={stock}

              min={0}

              maxFractionDigits={0}

              useGrouping={false}

              showButtons

              onValueChange={(event) => {

                setStock(event.value ?? null);

                setError('');

              }}

            />

            <small>
              Ingresa el total de piezas que tienes
              actualmente en existencia.
            </small>

          </div>

          {/* DIFERENCIA */}

          {stock !== null && (

            <div className="edit-stock-difference">

              <span>Diferencia de existencias</span>

              <strong

                className={
                  difference > 0
                    ? 'movement-positive'
                    : difference < 0
                      ? 'movement-negative'
                      : ''
                }

              >

                {difference > 0 ? '+' : ''}
                {difference} piezas

              </strong>

            </div>

          )}

          {/* ERRORES */}

          {error && (

            <p className="movement-error" role="alert">

              {error}

            </p>

          )}

          {/* ACCIONES */}

          <div className="movement-actions">

            <button

              type="button"

              className="stock-control-link"

              onClick={onHide}

            >

              Cancelar

            </button>

            <button

              type="submit"

              className="inventory-primary-button"

              disabled={
                stock === null ||
                stock === product.stock
              }

            >

              <i
                className="pi pi-save"
                aria-hidden="true"
              />

              Guardar existencias

            </button>

          </div>

        </form>

      ) : (

        <div className="movement-form">

          {/* CONFIRMACIÓN */}

          <div className="edit-stock-confirm-icon">

            <i
              className="pi pi-exclamation-triangle"
              aria-hidden="true"
            />

          </div>

          <p className="edit-stock-confirm-text">

            ¿Estás seguro de actualizar las existencias
            de este producto?

          </p>

          <div className="movement-preview">

            <div>

              <span>Actualmente</span>

              <strong>{product.stock}</strong>

            </div>

            <i
              className="pi pi-arrow-right"
              aria-hidden="true"
            />

            <div>

              <span>Nueva cantidad</span>

              <strong>{stock}</strong>

            </div>

          </div>

          <p>
            El cambio se reflejará automáticamente
            en el inventario y en el catálogo público.
          </p>

          {error && (

            <p className="movement-error" role="alert">

              {error}

            </p>

          )}

          <div className="movement-actions">

            <button

              type="button"

              className="stock-control-link"

              onClick={() => {

                setConfirming(false);

                setError('');

              }}

            >

              Regresar

            </button>

            <button

              type="button"

              className="inventory-primary-button"

              onClick={save}

            >

              <i
                className="pi pi-check"
                aria-hidden="true"
              />

              Confirmar cambio

            </button>

          </div>

        </div>

      )}

    </Dialog>

  );
}