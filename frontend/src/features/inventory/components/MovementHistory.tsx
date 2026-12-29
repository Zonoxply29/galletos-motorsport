import { useState } from 'react';

import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Tag } from 'primereact/tag';

import { movementLabels } from '../../../types/inventory';

import type {
  InventoryMovement,
  MovementType,
} from '../../../types/inventory';

/* =====================================
   OPCIONES DE FILTROS
===================================== */

const options = [

  { label: 'Todos los movimientos', value: 'all' },

  { label: 'Entradas', value: 'entry' },

  { label: 'Salidas', value: 'exit' },

  { label: 'Ajustes', value: 'adjustment' },

];

const severities = {

  entry: 'success',

  exit: 'danger',

  adjustment: 'warning',

} as const;

const PAGE_SIZE = 10;

/* =====================================
   NORMALIZAR BÚSQUEDA
===================================== */

function normalize(text: string) {

  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

}

interface Props {
  movements: InventoryMovement[];
}

/* =====================================
   HISTORIAL DE MOVIMIENTOS
===================================== */

export default function MovementHistory({
  movements,
}: Props) {

  const [search, setSearch] = useState('');

  const [type, setType] =
    useState<MovementType | 'all'>('all');

  const [page, setPage] = useState(0);

  /* APLICAR FILTROS */

  const filtered = movements.filter(
    (item) =>

      (type === 'all' || item.type === type) &&

      normalize([
        item.folio,
        item.sku,
        item.productName,
        item.reason,
        item.notes,
      ].join(' ')).includes(normalize(search))
  );

  /* PAGINACIÓN */

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    pages - 1
  );

  const visible = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE
  );

  return (

    <section className="stock-control-panel movement-history">

      {/* ENCABEZADO */}

      <div className="stock-control-heading">

        <h2>Historial de movimientos</h2>

        <p>
          Consulta las entradas, salidas y ajustes
          registrados desde la activación de esta función.
        </p>

      </div>

      {/* FILTROS */}

      <div className="stock-control-filters">

        <div className="inventory-filter">

          <label htmlFor="history-search">
            Buscar movimiento
          </label>

          <InputText

            id="history-search"

            value={search}

            placeholder="Folio, producto, SKU o motivo..."

            onChange={(event) => {

              setSearch(event.target.value);

              setPage(0);

            }}

          />

        </div>

        <div className="inventory-filter">

          <label htmlFor="history-type">
            Tipo
          </label>

          <Dropdown

            inputId="history-type"

            options={options}

            value={type}

            panelClassName="gm-product-dropdown-panel"

            onChange={(event) => {

              setType(event.value);

              setPage(0);

            }}

          />

        </div>

      </div>

      {/* RESULTADOS */}

      <div className="inventory-results">

        <span aria-live="polite">
          {filtered.length} movimientos
        </span>

        <button

          type="button"

          onClick={() => {

            setSearch('');

            setType('all');

            setPage(0);

          }}

        >
          Limpiar filtros
        </button>

      </div>

      {/* MOVIMIENTOS */}

      {visible.length === 0 ? (

        <div className="stock-control-empty">

          <i
            className="pi pi-history"
            aria-hidden="true"
          />

          <strong>

            {movements.length

              ? 'No hay coincidencias.'

              : 'Todavía no hay movimientos registrados.'}

          </strong>

        </div>

      ) : (

        <div className="movement-history-list">

          {visible.map((item) => (

            <article
              key={item.id}
              className="movement-history-card"
            >

              {/* TIPO Y FECHA */}

              <div className="movement-history-top">

                <Tag
                  value={movementLabels[item.type]}
                  severity={severities[item.type]}
                />

                <time dateTime={item.createdAt}>

                  {new Date(item.createdAt).toLocaleString(
                    'es-MX',
                    {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }
                  )}

                </time>

              </div>

              {/* PRODUCTO */}

              <div className="movement-history-product">

                <strong>{item.productName}</strong>

                <span>
                  {item.sku} · {item.folio}
                </span>

              </div>

              {/* EXISTENCIAS */}

              <div className="movement-history-values">

                <div>

                  <span>Antes</span>

                  <strong>{item.previousStock}</strong>

                </div>

                <div>

                  <span>Movimiento</span>

                  <strong

                    className={
                      item.change > 0
                        ? 'movement-positive'
                        : 'movement-negative'
                    }

                  >

                    {item.change > 0 ? '+' : ''}
                    {item.change}

                  </strong>

                </div>

                <div>

                  <span>Después</span>

                  <strong>{item.newStock}</strong>

                </div>

              </div>

              {/* MOTIVO */}

              <div className="movement-history-reason">

                <strong>Motivo</strong>

                <p>{item.reason}</p>

                {item.notes && (

                  <small>{item.notes}</small>

                )}

              </div>

            </article>

          ))}

        </div>

      )}

      {/* PAGINACIÓN */}

      {pages > 1 && (

        <div className="movement-pagination">

          <button

            type="button"

            className="stock-control-link"

            disabled={currentPage === 0}

            onClick={() =>
              setPage(currentPage - 1)
            }

          >
            Anterior
          </button>

          <span>
            Página {currentPage + 1} de {pages}
          </span>

          <button

            type="button"

            className="stock-control-link"

            disabled={currentPage === pages - 1}

            onClick={() =>
              setPage(currentPage + 1)
            }

          >
            Siguiente
          </button>

        </div>

      )}

    </section>

  );

}