import { useState } from 'react';
import type { FormEvent } from 'react';

import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';

import {
  catalogRepository,
} from '../../services/catalog.repository';

import { vehicleCategories } from '../../config/catalog';

import './catalog-manager.css';

/* =====================================
   TIPOS
===================================== */

export type CatalogManagerMode =
  | 'brands'
  | 'vehicles';

interface CatalogManagerDialogProps {
  mode: CatalogManagerMode;
  onHide: () => void;
  onChanged: () => void;
}

interface CatalogItem {
  id: string;
  name: string;
  brand?: string;
}

/* =====================================
   NORMALIZAR TEXTO
===================================== */

function normalize(value: string): string {

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

}

/* =====================================
   COMPONENTE PRINCIPAL
===================================== */

export default function CatalogManagerDialog({
  mode,
  onHide,
  onChanged,
}: CatalogManagerDialogProps) {

  const isBrand = mode === 'brands';

  const singular = isBrand
    ? 'marca'
    : 'vehículo';

  const plural = isBrand
    ? 'marcas'
    : 'vehículos';

  const [search, setSearch] = useState('');

  const [name, setName] = useState('');

  const [brand, setBrand] = useState('');

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [pendingDelete, setPendingDelete] =
    useState<CatalogItem | null>(null);

  const [error, setError] = useState('');

  const [notice, setNotice] = useState('');

  const [items, setItems] = useState<CatalogItem[]>(
    () => isBrand
      ? catalogRepository.listBrands()
      : catalogRepository.listVehicles()
  );

  const [brands, setBrands] = useState(
    () => catalogRepository.listBrands()
  );

  /* =====================================
     OPCIONES DE MARCAS
  ===================================== */

  const brandOptions = brands.map((item) => ({

    label: item.name,

    value: item.name,

  }));

  /* =====================================
     FILTRAR RESULTADOS
  ===================================== */

  const visibleItems = items.filter((item) => {

    const text = normalize(

      `${item.name} ${item.brand ?? ''}`

    );

    return text.includes(normalize(search));

  });

  /* =====================================
     ACTUALIZAR INFORMACIÓN
  ===================================== */

  function refresh() {

    setItems(

      isBrand

        ? catalogRepository.listBrands()

        : catalogRepository.listVehicles()

    );

    setBrands(
      catalogRepository.listBrands()
    );

    onChanged();

  }

  /* =====================================
     LIMPIAR FORMULARIO
  ===================================== */

  function resetForm() {

    setName('');

    setBrand('');

    setEditingId(null);

    setError('');

  }

  /* =====================================
     GUARDAR REGISTRO
  ===================================== */

  function save(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();

    setError('');

    setNotice('');

    if (!name.trim()) {

      setError(
        `Ingresa el nombre de la opción.`
      );

      return;

    }

    if (!isBrand && !brand) {

      setError(
        'Selecciona la marca del vehículo.'
      );

      return;

    }

    try {

      if (isBrand) {

        if (editingId) {

          catalogRepository.updateBrand(
            editingId,
            name
          );

        } else {

          catalogRepository.createBrand(name);

        }

      } else {

        if (editingId) {

          catalogRepository.updateVehicle(
            editingId,
            name,
            brand
          );

        } else {

          catalogRepository.createVehicle(
            name,
            brand
          );

        }

      }

      const message = editingId

        ? 'Registro actualizado correctamente.'

        : 'Registro agregado correctamente.';

      resetForm();

      refresh();

      setNotice(message);

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : 'No fue posible guardar el registro.'

      );

    }

  }

  /* =====================================
     EDITAR REGISTRO
  ===================================== */

  function edit(item: CatalogItem) {

    setEditingId(item.id);

    setName(item.name);

    setBrand(item.brand ?? '');

    setError('');

    setNotice('');

  }

  /* =====================================
     SOLICITAR ELIMINACIÓN
  ===================================== */

  function requestDelete(item: CatalogItem) {

    setPendingDelete(item);

    setError('');

    setNotice('');

  }

  /* =====================================
     CONFIRMAR ELIMINACIÓN
  ===================================== */

  function confirmDelete() {

    if (!pendingDelete) return;

    try {

      if (isBrand) {

        catalogRepository.deleteBrand(
          pendingDelete.id
        );

      } else {

        catalogRepository.deleteVehicle(
          pendingDelete.id
        );

      }

      if (editingId === pendingDelete.id) {

        resetForm();

      }

      setPendingDelete(null);

      refresh();

      setNotice(
        'Registro eliminado correctamente.'
      );

    } catch (err) {

      setPendingDelete(null);

      setError(

        err instanceof Error

          ? err.message

          : 'No fue posible eliminar el registro.'

      );

    }

  }

  /* =====================================
     PROTEGER VEHÍCULOS ORIGINALES
  ===================================== */

  function isProtected(item: CatalogItem) {

    return (

      !isBrand &&

      vehicleCategories.some(

        (vehicle) => vehicle.id === item.id

      )

    );

  }

  return (

    <Dialog

      visible

      header={
        isBrand
          ? 'Administrar marcas'
          : 'Administrar vehículos'
      }

      onHide={onHide}

      modal
      blockScroll

      draggable={false}
      resizable={false}
      dismissableMask={false}

      className="gm-catalog-manager"

      maskClassName="gm-catalog-manager-mask"

      style={{
        width: 'min(640px, calc(100vw - 24px))',
      }}

    >

      {/* DESCRIPCIÓN */}

      <p className="catalog-manager-description">

        Administra las opciones disponibles
        para tus productos.

      </p>

      {/* MENSAJE DE ÉXITO */}

      {notice && (

        <div

          className="catalog-manager-notice"

          role="status"

        >

          <i
            className="pi pi-check-circle"
            aria-hidden="true"
          />

          <span>{notice}</span>

          <button

            type="button"

            onClick={() => setNotice('')}

            aria-label="Cerrar aviso"

          >

            <i className="pi pi-times" />

          </button>

        </div>

      )}

      {/* MENSAJE DE ERROR */}

      {error && (

        <div

          className="catalog-manager-error"

          role="alert"

        >

          <i
            className="pi pi-exclamation-circle"
            aria-hidden="true"
          />

          <span>{error}</span>

        </div>

      )}

      {/* FORMULARIO */}

      {!pendingDelete && (

        <form

          className="catalog-manager-form"

          onSubmit={save}

        >

          <h3>

            {editingId

              ? `Editar ${singular}`

              : `Agregar ${isBrand ? 'nueva marca' : 'nuevo vehículo'}`

            }

          </h3>

          <div className="catalog-manager-field">

            <label htmlFor="catalog-manager-name">

              Nombre *

            </label>

            <InputText

              id="catalog-manager-name"

              value={name}

              maxLength={80}

              placeholder={
                isBrand
                  ? 'Ej. Bosch, Brembo...'
                  : 'Ej. Golf, Jetta...'
              }

              onChange={(event) => {

                setName(event.target.value);

                setError('');

              }}

            />

          </div>

          {/* MARCA DEL VEHÍCULO */}

          {!isBrand && (

            <div className="catalog-manager-field">

              <label htmlFor="catalog-manager-brand">

                Marca del vehículo *

              </label>

              <Dropdown

                inputId="catalog-manager-brand"

                value={brand}

                options={brandOptions}

                placeholder="Selecciona una marca"

                filter

                filterPlaceholder="Buscar marca..."

                panelClassName="gm-product-dropdown-panel"

                emptyMessage="No hay marcas registradas."

                onChange={(event) => {

                  setBrand(event.value);

                  setError('');

                }}

              />

              <small>

                Si la marca no existe, regístrala
                primero desde Administrar marcas.

              </small>

            </div>

          )}

          {/* ACCIONES DEL FORMULARIO */}

          <div className="catalog-manager-form-actions">

            {editingId && (

              <button

                type="button"

                className="catalog-manager-secondary"

                onClick={resetForm}

              >

                Cancelar edición

              </button>

            )}

            <button

              type="submit"

              className="catalog-manager-primary"

              disabled={
                !name.trim() ||
                (!isBrand && !brand)
              }

            >

              <i

                className={
                  editingId
                    ? 'pi pi-save'
                    : 'pi pi-plus'
                }

                aria-hidden="true"

              />

              {editingId
                ? 'Guardar cambios'
                : 'Agregar registro'
              }

            </button>

          </div>

        </form>

      )}

      {/* CONFIRMACIÓN DE ELIMINACIÓN */}

      {pendingDelete && (

        <div className="catalog-manager-confirm">

          <i

            className="pi pi-exclamation-triangle"

            aria-hidden="true"

          />

          <h3>Confirmar eliminación</h3>

          <p>

            ¿Estás seguro de eliminar

            {' '}

            <strong>{pendingDelete.name}</strong>

            ?

          </p>

          <small>

            Esta acción no se puede deshacer.
            Los registros asociados a productos
            estarán protegidos.

          </small>

          <div className="catalog-manager-form-actions">

            <button

              type="button"

              className="catalog-manager-secondary"

              onClick={() => setPendingDelete(null)}

            >

              Cancelar

            </button>

            <button

              type="button"

              className="catalog-manager-danger"

              onClick={confirmDelete}

            >

              <i
                className="pi pi-trash"
                aria-hidden="true"
              />

              Eliminar

            </button>

          </div>

        </div>

      )}

      {/* LISTADO */}

      <section className="catalog-manager-list-section">

        <div className="catalog-manager-list-heading">

          <h3>

            {isBrand
              ? 'Marcas registradas'
              : 'Vehículos registrados'
            }

          </h3>

          <span>

            {items.length} registros

          </span>

        </div>

        {/* BUSCADOR */}

        <div className="catalog-manager-search">

          <i
            className="pi pi-search"
            aria-hidden="true"
          />

          <InputText

            value={search}

            placeholder={`Buscar ${plural}...`}

            aria-label={`Buscar ${plural}`}

            onChange={(event) =>
              setSearch(event.target.value)
            }

          />

        </div>

        {/* RESULTADOS */}

        <div className="catalog-manager-list">

          {visibleItems.length > 0 ? (

            visibleItems.map((item) => {

              const protectedItem =
                isProtected(item);

              return (

                <article

                  key={item.id}

                  className={`catalog-manager-item${
                    editingId === item.id
                      ? ' is-editing'
                      : ''
                  }`}

                >

                  <div className="catalog-manager-item-icon">

                    <i

                      className={
                        isBrand
                          ? 'pi pi-tag'
                          : 'pi pi-car'
                      }

                      aria-hidden="true"

                    />

                  </div>

                  <div className="catalog-manager-item-info">

                    <strong>{item.name}</strong>

                    {!isBrand && (

                      <small>{item.brand}</small>

                    )}

                    {protectedItem && (

                      <span className="catalog-manager-protected">

                        <i
                          className="pi pi-lock"
                          aria-hidden="true"
                        />

                        Original del sitio

                      </span>

                    )}

                  </div>

                  {/* ACCIONES */}

                  <div className="catalog-manager-item-actions">

                    <button

                      type="button"

                      className="catalog-manager-edit"

                      title={
                        protectedItem
                          ? 'Registro protegido'
                          : 'Editar registro'
                      }

                      aria-label={`Editar ${item.name}`}

                      disabled={
                        protectedItem ||
                        pendingDelete !== null
                      }

                      onClick={() => edit(item)}

                    >

                      <i className="pi pi-pencil" />

                    </button>

                    <button

                      type="button"

                      className="catalog-manager-delete"

                      title={
                        protectedItem
                          ? 'Registro protegido'
                          : 'Eliminar registro'
                      }

                      aria-label={`Eliminar ${item.name}`}

                      disabled={
                        protectedItem ||
                        pendingDelete !== null
                      }

                      onClick={() => requestDelete(item)}

                    >

                      <i className="pi pi-trash" />

                    </button>

                  </div>

                </article>

              );

            })

          ) : (

            <div className="catalog-manager-empty">

              <i
                className="pi pi-search"
                aria-hidden="true"
              />

              <strong>

                No se encontraron resultados.

              </strong>

              <small>

                Agrega un registro o modifica tu búsqueda.

              </small>

            </div>

          )}

        </div>

      </section>

      {/* CERRAR DIÁLOGO */}

      <footer className="catalog-manager-footer">

        <button

          type="button"

          className="catalog-manager-secondary"

          onClick={onHide}

        >

          <i
            className="pi pi-check"
            aria-hidden="true"
          />

          Finalizar

        </button>

      </footer>

    </Dialog>

  );

}