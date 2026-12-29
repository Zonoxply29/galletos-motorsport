import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

import { Dialog } from 'primereact/dialog';

import type { ProductImage } from '../../../types/product';

import './product-image-manager.css';
import './unsaved-changes-dialog.css';

/* =====================================
   CONFIGURACIÓN
===================================== */

const MAX_IMAGES = 6;

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const MAX_DATA_URL_LENGTH = 145_000;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

interface ProductImageManagerProps {
  images: ProductImage[];
  productName: string;
  onChange: (images: ProductImage[]) => void;
  onBusyChange: (busy: boolean) => void;
}

/* =====================================
   PROCESAMIENTO DE IMÁGENES
===================================== */

async function prepareImage(
  file: Blob
): Promise<string> {

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      'Formato no compatible. Usa JPG, PNG o WebP.'
    );
  }

  if (
    file.size > MAX_FILE_SIZE ||
    file.size === 0
  ) {
    throw new Error(
      'La imagen debe pesar entre 1 byte y 10 MB.'
    );
  }

  const objectUrl = URL.createObjectURL(file);

  try {

    const image = new Image();

    image.src = objectUrl;

    await image.decode();

    if (
      !image.naturalWidth ||
      !image.naturalHeight
    ) {
      throw new Error(
        'La imagen no es válida.'
      );
    }

    const canvas =
      document.createElement('canvas');

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error(
        'No fue posible procesar la imagen.'
      );
    }

    let maxSide = 1280;

    while (maxSide >= 320) {

      const scale = Math.min(
        1,
        maxSide /
          Math.max(
            image.naturalWidth,
            image.naturalHeight
          )
      );

      canvas.width = Math.max(
        1,
        Math.round(
          image.naturalWidth * scale
        )
      );

      canvas.height = Math.max(
        1,
        Math.round(
          image.naturalHeight * scale
        )
      );

      ctx.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );

      for (const quality of [
        0.82,
        0.70,
        0.58,
        0.46,
      ]) {

        const dataUrl = canvas.toDataURL(
          'image/webp',
          quality
        );

        if (
          dataUrl.startsWith(
            'data:image/webp;base64,'
          ) &&
          dataUrl.length <= MAX_DATA_URL_LENGTH
        ) {
          return dataUrl;
        }

      }

      maxSide = Math.floor(maxSide * 0.75);

    }

    throw new Error(
      'No se pudo comprimir la imagen. Reduce sus dimensiones.'
    );

  } finally {

    URL.revokeObjectURL(objectUrl);

  }

}

/* =====================================
   GESTOR DE FOTOGRAFÍAS
===================================== */

export default function ProductImageManager({
  images,
  productName,
  onChange,
  onBusyChange,
}: ProductImageManagerProps) {

  const inputRef =
    useRef<HTMLInputElement>(null);

  const busyRef = useRef(false);

  const [busy, setBusy] =
    useState(false);

  const [dragging, setDragging] =
    useState(false);

  const [message, setMessage] =
    useState('');

  const [pendingDelete, setPendingDelete] =
    useState<string | null>(null);

  const [duplicates, setDuplicates] =
    useState<string[]>([]);

  /* =====================================
     AGREGAR FOTOGRAFÍAS
  ===================================== */

  async function addFiles(files: File[]) {

    if (
      busyRef.current ||
      files.length === 0
    ) {
      return;
    }

    const remaining = Math.max(
      0,
      MAX_IMAGES - images.length
    );

    if (remaining === 0) {

      setMessage(
        'Elimina una imagen para agregar otra.'
      );

      return;

    }

    busyRef.current = true;

    setBusy(true);

    onBusyChange(true);

    setMessage('');

    const added: ProductImage[] = [];
    const errors: string[] = [];
    const repeated: string[] = [];

    // Imágenes existentes para detectar duplicados.
    const known = new Set(
      images.map((image) => image.url)
    );

    try {

      /* PREPARAR IMÁGENES EXISTENTES */

      for (const image of images) {

        if (image.url.startsWith('data:')) {
          continue;
        }

        try {

          const url = new URL(
            image.url,
            window.location.href
          );

          if (
            url.origin !== window.location.origin
          ) {
            continue;
          }

          const response = await fetch(url);

          if (response.ok) {

            known.add(
              await prepareImage(
                await response.blob()
              )
            );

          }

        } catch {

          // Conservamos las imágenes anteriores
          // aunque no se puedan volver a procesar.

        }

      }

      let limitReached = false;

      /* PROCESAR NUEVOS ARCHIVOS */

      for (const file of files) {

        if (added.length >= remaining) {

          limitReached = true;

          break;

        }

        try {

          const url =
            await prepareImage(file);

          /* DETECTAR IMAGEN DUPLICADA */

          if (known.has(url)) {

            repeated.push(file.name);

            continue;

          }

          known.add(url);

          added.push({

            id: crypto.randomUUID(),

            url,

            alt:
              productName.trim() ||
              'Fotografía del producto',

          });

        } catch (error) {

          errors.push(

            file.name + ': ' +

            (
              error instanceof Error
                ? error.message
                : 'No se pudo cargar.'
            )

          );

        }

      }

      if (limitReached) {

        errors.push(
          'Se alcanzó el máximo de fotografías. Los archivos restantes no se agregaron.'
        );

      }

      if (added.length > 0) {

        onChange([
          ...images,
          ...added,
        ]);

      }

      setMessage(errors.join(' '));

      // Mostrar aviso de fotografías repetidas.
      setDuplicates(repeated);

    } finally {

      busyRef.current = false;

      setBusy(false);

      onBusyChange(false);

    }

  }

  /* =====================================
     SELECCIONAR ARCHIVOS
  ===================================== */

  function handleInput(
    event: ChangeEvent<HTMLInputElement>
  ) {

    const files = Array.from(
      event.target.files ?? []
    );

    event.target.value = '';

    void addFiles(files);

  }

  /* =====================================
     ARRASTRAR FOTOGRAFÍAS
  ===================================== */

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {

    event.preventDefault();

    setDragging(false);

    void addFiles(
      Array.from(
        event.dataTransfer.files
      )
    );

  }

  /* =====================================
     CONFIRMAR ELIMINACIÓN
  ===================================== */

  function requestRemoval(id: string) {

    if (!busyRef.current) {

      setPendingDelete(id);

    }

  }

  function closeDialog() {

    setPendingDelete(null);

    setDuplicates([]);

  }

  function confirmRemoval() {

    if (
      pendingDelete !== null &&
      !busyRef.current
    ) {

      onChange(
        images.filter(
          (image) =>
            image.id !== pendingDelete
        )
      );

      setMessage('');

    }

    closeDialog();

  }

  /* =====================================
     REORDENAR FOTOGRAFÍAS
  ===================================== */

  function moveImage(
    index: number,
    target: number
  ) {

    if (
      busyRef.current ||
      !Number.isInteger(target) ||
      target < 0 ||
      target >= images.length ||
      target === index
    ) {
      return;
    }

    const next = [...images];

    const [selected] =
      next.splice(index, 1);

    next.splice(target, 0, selected);

    onChange(next);

  }

  return (

    <div className="product-image-manager">

      {/* =====================================
          DIÁLOGOS DE VALIDACIÓN
      ===================================== */}

      <Dialog
        visible={
          pendingDelete !== null ||
          duplicates.length > 0
        }
        onHide={closeDialog}
        header={
          pendingDelete !== null
            ? '¿Eliminar fotografía?'
            : 'Fotografía repetida'
        }
        modal
        blockScroll
        closable={false}
        closeOnEscape
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="gm-unsaved-dialog"
        maskClassName="gm-unsaved-mask"
        baseZIndex={10000}
        style={{
          width: 'min(460px, calc(100vw - 32px))',
        }}
      >

        <div className="gm-unsaved-content">

          <div className="gm-unsaved-icon">

            <i
              className="pi pi-exclamation-triangle"
              aria-hidden="true"
            />

          </div>

          {pendingDelete !== null ? (

            <>

              <p>

                Esta fotografía se quitará de la
                galería cuando guardes el producto.

              </p>

              {images[0]?.id === pendingDelete && (

                <p>

                  {images.length > 1

                    ? 'La siguiente fotografía pasará a ser la principal.'

                    : 'El producto se quedará sin fotografías.'}

                </p>

              )}

              <div className="gm-unsaved-actions">

                <button
                  type="button"
                  className="gm-unsaved-continue"
                  onClick={closeDialog}
                  autoFocus
                >
                  Conservar foto
                </button>

                <button
                  type="button"
                  className="gm-unsaved-discard"
                  onClick={confirmRemoval}
                >
                  Eliminar foto
                </button>

              </div>

            </>

          ) : (

            <>

              <p>

                Las siguientes imágenes ya estaban
                en la galería y no se agregaron:

              </p>

              <ul className="product-image-duplicates">

                {duplicates.map((name, index) => (

                  <li key={index}>
                    {name}
                  </li>

                ))}

              </ul>

              <button
                type="button"
                className="gm-unsaved-continue product-image-dialog-ok"
                onClick={closeDialog}
                autoFocus
              >
                Entendido
              </button>

            </>

          )}

        </div>

      </Dialog>

      {/* INPUT DE ARCHIVOS */}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={handleInput}
        disabled={
          busy ||
          images.length >= MAX_IMAGES
        }
      />

      {/* ZONA DE CARGA */}

      <div
        className={
          `product-image-dropzone${
            dragging
              ? ' is-dragging'
              : ''
          }`
        }
        onDragOver={(event) => {

          event.preventDefault();

          if (
            !busy &&
            images.length < MAX_IMAGES
          ) {
            setDragging(true);
          }

        }}
        onDragLeave={() =>
          setDragging(false)
        }
        onDrop={handleDrop}
      >

        <i
          className={
            busy
              ? 'pi pi-spin pi-spinner'
              : 'pi pi-cloud-upload'
          }
          aria-hidden="true"
        />

        <strong>

          {busy
            ? 'Procesando fotografías…'
            : 'Arrastra las fotografías aquí'}

        </strong>

        <span>
          JPG, PNG o WebP · Hasta 10 MB por archivo
        </span>

        <button
          type="button"
          className="product-image-upload"
          disabled={
            busy ||
            images.length >= MAX_IMAGES
          }
          onClick={() =>
            inputRef.current?.click()
          }
        >

          <i
            className="pi pi-plus"
            aria-hidden="true"
          />

          Seleccionar imágenes

        </button>

        <small aria-live="polite">
          {images.length} de {MAX_IMAGES} fotografías
        </small>

      </div>

      {/* MENSAJES DE VALIDACIÓN */}

      {message && (

        <p
          className="product-image-message"
          role="alert"
        >
          {message}
        </p>

      )}

      {/* GALERÍA DE FOTOGRAFÍAS */}

      {images.length > 0 && (

        <>

          <p className="product-image-hint">

            Elige la foto que aparecerá primero
            en el catálogo. Usa el selector de
            posición para organizar las demás.

          </p>

          <div className="product-image-grid">

            {images.map((image, index) => (

              <article
                key={image.id}
                className={
                  `product-image-item${
                    index === 0
                      ? ' is-primary'
                      : ''
                  }`
                }
              >

                {/* PREVISUALIZACIÓN */}

                <div className="product-image-preview">

                  <img
                    src={image.url}
                    alt={image.alt}
                  />

                  {index === 0 && (

                    <span className="product-image-badge">

                      Foto principal

                    </span>

                  )}

                </div>

                {/* CONTROLES */}

                <div className="product-image-controls">

                  <strong className="product-image-position">

                    Foto {index + 1} de {images.length}

                  </strong>

                  {/* ESTABLECER FOTO PRINCIPAL */}

                  {index === 0 ? (

                    <span className="product-image-primary-status">

                      <i
                        className="pi pi-check-circle"
                        aria-hidden="true"
                      />

                      Se muestra en el catálogo

                    </span>

                  ) : (

                    <button
                      type="button"
                      className="product-image-primary-action"
                      disabled={busy}
                      onClick={() =>
                        moveImage(index, 0)
                      }
                    >

                      Usar como principal

                    </button>

                  )}

                  {/* POSICIÓN EN LA GALERÍA */}

                  <label className="product-image-order">

                    Posición en la galería

                    <select
                      value={index}
                      disabled={
                        busy ||
                        images.length === 1
                      }
                      onChange={(event) =>

                        moveImage(
                          index,
                          Number(event.target.value)
                        )

                      }
                    >

                      {images.map((_, position) => (

                        <option
                          key={position}
                          value={position}
                        >

                          {position === 0

                            ? '1 · Principal'

                            : `${position + 1} · Foto ${position + 1}`}

                        </option>

                      ))}

                    </select>

                  </label>

                  {/* ELIMINAR FOTO */}

                  <button
                    type="button"
                    className="product-image-remove"
                    disabled={busy}
                    onClick={() =>
                      requestRemoval(image.id)
                    }
                  >

                    <i
                      className="pi pi-trash"
                      aria-hidden="true"
                    />

                    Eliminar foto

                  </button>

                </div>

              </article>

            ))}

          </div>

        </>

      )}

    </div>

  );

}