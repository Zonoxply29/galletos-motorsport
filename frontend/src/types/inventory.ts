export type MovementType =
  | 'entry'
  | 'exit'
  | 'adjustment';

export interface InventoryMovement {
  id: string;
  folio: string;
  productId: string;
  sku: string;
  productName: string;
  type: MovementType;
  previousStock: number;
  newStock: number;
  change: number;
  reason: string;
  notes: string;
  createdAt: string;
}

export interface MovementDraft {
  productId: string;
  type: MovementType;
  quantity: number;
  expectedStock: number;
  reason: string;
  notes: string;
}

/* =====================================
   TIPOS DE MOVIMIENTOS
===================================== */

export const movementLabels: Record<MovementType, string> = {
  entry: 'Entrada',
  exit: 'Salida',
  adjustment: 'Ajuste',
};

/* =====================================
   CÁLCULO DE EXISTENCIAS
===================================== */

export function calculateStock(
  current: number,
  type: MovementType,
  quantity: number
): number {

  if (!Number.isSafeInteger(current) || current < 0) {
    throw new Error(
      'Las existencias actuales no son válidas.'
    );
  }

  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new Error(
      'Ingresa una cantidad entera válida.'
    );
  }

  if (type !== 'adjustment' && quantity === 0) {
    throw new Error(
      'La cantidad debe ser mayor a cero.'
    );
  }

  let next: number;

  switch (type) {

    case 'entry':
      next = current + quantity;
      break;

    case 'exit':
      next = current - quantity;
      break;

    case 'adjustment':
      next = quantity;
      break;

    default:
      throw new Error(
        'El tipo de movimiento no es válido.'
      );
  }

  if (!Number.isSafeInteger(next) || next < 0) {
    throw new Error(
      'El movimiento dejaría existencias negativas o inválidas.'
    );
  }

  if (next === current) {
    throw new Error(
      'El movimiento no modifica las existencias.'
    );
  }

  return next;
}