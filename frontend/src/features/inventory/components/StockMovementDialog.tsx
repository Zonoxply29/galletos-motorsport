import { useState } from 'react';
import type { FormEvent } from 'react';

import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';

import { inventoryService } from '../../../services/inventory.service';

import {
  calculateStock,
  movementLabels,
} from '../../../types/inventory';

import type {
  InventoryMovement,
  MovementType,
} from '../../../types/inventory';

import type { Product } from '../../../types/product';

/* =====================================
   OPCIONES DE MOVIMIENTOS
===================================== */

const options = [
  {
    label: 'Entrada de mercancía',
    value: 'entry',
  },
  {
    label: 'Salida de mercancía',
    value: 'exit',
  },
  {
    label: 'Ajuste por conteo físico',
    value: 'adjustment',
  },
];

interface Props {
  product: Product;
  onHide: () => void;
  onSaved: (movement: InventoryMovement) => void;
}

/* =====================================
   DIÁLOGO DE MOVIMIENTOS
===================================== */

export default function StockMovementDialog({
  product,
  onHide,
  onSaved,
}: Props) {

  const [type, setType] =
    useState<MovementType>('entry');

  const [quantity, setQuantity] =
    useState<number | null>(null);

  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  const [confirming, setConfirming] = useState(false);

  const [error, setError] = useState('');

  /* CALCULAR EXISTENCIAS FUTURAS */

  let nextStock: number | null = null;

  if (quantity !== null) {

    try {

      nextStock = calculateStock(
        product.stock,
        type,
        quantity
      );

    } catch {
      // El error se mostrará al intentar continuar.
    }

  }

  /* REVISAR MOVIMIENTO */

  function review(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError('');

    try {

      if (quantity === null) {
        throw new Error(
          'Ingresa la cantidad.'
        );
      }

      calculateStock(
        product.stock,
        type,
        quantity
      );

      if (!reason.trim()) {
        throw new Error(
          'Escribe el motivo del movimiento.'
        );
      }

      setConfirming(true);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Revisa los datos.'
      );

    }

  }

  /* GUARDAR MOVIMIENTO */

  function save() {

    if (quantity === null || !confirming) {
      return;
    }

    setError('');

    try {

      const movement =
        inventoryService.registerMovement({

          productId: product.id,

          type,

          quantity,

          expectedStock: product.stock,

          reason,

          notes,

        });

      onSaved(movement);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible registrar el movimiento.'
      );

    }

  }

  return (

    <Dialog

      visible

      onHide={onHide}

      header={
        confirming
          ? 'Confirmar movimiento'
          : 'Registrar movimiento'
      }

      modal
      blockScroll
      draggable={false}
      resizable={false}
      dismissableMask={false}

      className="gm-movement-dialog"
      maskClassName="gm-movement-mask"

      style={{
        width: 'min(520px, calc(100vw - 24px))',
      }}

    >

      {/* PRODUCTO */}

      <div className="movement-product">

        <strong>{product.name}</strong>

        <span>{product.sku}</span>

      </div>

      {!confirming ? (

        <form
          className="movement-form"
          onSubmit={review}
        >

          {/* TIPO DE MOVIMIENTO */}

          <div className="inventory-filter">

            <label htmlFor="movement-type">
              Tipo de movimiento
            </label>

            <Dropdown

              inputId="movement-type"

              value={type}

              options={options}

              panelClassName="gm-product-dropdown-panel"

              onChange={(event) => {

                setType(event.value);

                setQuantity(null);

                setError('');

              }}

            />

          </div>

          {/* CANTIDAD */}

          <div className="inventory-filter">

            <label htmlFor="movement-quantity">

              {type === 'adjustment'
                ? 'Total de piezas contadas *'
                : 'Cantidad de piezas *'}

            </label>

            <InputNumber

              inputId="movement-quantity"

              value={quantity}

              min={type === 'adjustment' ? 0 : 1}

              maxFractionDigits={0}

              useGrouping={false}

              onValueChange={(event) =>
                setQuantity(event.value ?? null)
              }

            />

            {type === 'adjustment' && (

              <small>
                Escribe el total físico, no la diferencia.
              </small>

            )}

          </div>

          {/* MOTIVO */}

          <div className="inventory-filter">

            <label htmlFor="movement-reason">
              Motivo *
            </label>

            <InputText

              id="movement-reason"

              value={reason}

              maxLength={150}

              placeholder="Ej. Reposición de mercancía"

              onChange={(event) =>
                setReason(event.target.value)
              }

            />

          </div>

          {/* OBSERVACIONES */}

          <div className="inventory-filter">

            <label htmlFor="movement-notes">
              Observaciones
            </label>

            <InputTextarea

              id="movement-notes"

              value={notes}

              maxLength={500}

              rows={3}

              onChange={(event) =>
                setNotes(event.target.value)
              }

            />

          </div>

          {/* VISTA PREVIA */}

          <div
            className="movement-preview"
            aria-live="polite"
          >

            <div>

              <span>Actual</span>

              <strong>{product.stock}</strong>

            </div>

            <i
              className="pi pi-arrow-right"
              aria-hidden="true"
            />

            <div>

              <span>Después</span>

              <strong>{nextStock ?? '—'}</strong>

            </div>

          </div>

          {/* ERRORES */}

          {error && (

            <p
              className="movement-error"
              role="alert"
            >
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

            >
              Revisar movimiento
            </button>

          </div>

        </form>

      ) : (

        /* CONFIRMACIÓN */

        <div className="movement-form">

          <p>
            ¿Confirmas registrar este movimiento?
            Las existencias se actualizarán y quedará
            guardado en el historial.
          </p>

          <div className="movement-summary">

            <span>
              {movementLabels[type]}
            </span>

            <strong>
              {product.stock} → {nextStock ?? '—'} piezas
            </strong>

            <p>{reason}</p>

            {notes && (

              <small>{notes}</small>

            )}

          </div>

          {error && (

            <p
              className="movement-error"
              role="alert"
            >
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
              Confirmar y guardar
            </button>

          </div>

        </div>

      )}

    </Dialog>

  );

}