import { useEffect } from 'react';

import type { RefObject } from 'react';

import { useBlocker } from 'react-router';

import { Dialog } from 'primereact/dialog';

import './unsaved-changes-dialog.css';

/* =====================================
   PROPIEDADES
===================================== */

interface UnsavedChangesDialogProps {

  active: boolean;

  allowNavigation: RefObject<boolean>;

}

/* =====================================
   DIÁLOGO DE CAMBIOS SIN GUARDAR
===================================== */

export default function UnsavedChangesDialog({
  active,
  allowNavigation,
}: UnsavedChangesDialogProps) {

  /* =====================================
     BLOQUEAR NAVEGACIÓN
  ===================================== */

  const blocker = useBlocker(
    ({
      currentLocation,
      nextLocation,
    }) =>

      active &&

      !allowNavigation.current &&

      (
        currentLocation.pathname !==
          nextLocation.pathname ||

        currentLocation.search !==
          nextLocation.search ||

        currentLocation.hash !==
          nextLocation.hash
      )

  );

  /* =====================================
     PROTEGER RECARGA Y CIERRE DE PESTAÑA
  ===================================== */

  useEffect(() => {

    if (!active) {
      return;
    }

    function handleBeforeUnload(
      event: BeforeUnloadEvent
    ) {

      if (allowNavigation.current) {
        return;
      }

      event.preventDefault();

      event.returnValue = '';

    }

    window.addEventListener(
      'beforeunload',
      handleBeforeUnload
    );

    return () => {

      window.removeEventListener(
        'beforeunload',
        handleBeforeUnload
      );

    };

  }, [
    active,
    allowNavigation,
  ]);

  /* =====================================
     CONTINUAR EDITANDO
  ===================================== */

  function keepEditing() {

    if (blocker.state === 'blocked') {

      blocker.reset();

    }

  }

  /* =====================================
     DESCARTAR CAMBIOS
  ===================================== */

  function discardChanges() {

    if (blocker.state === 'blocked') {

      blocker.proceed();

    }

  }

  return (

    <Dialog
      visible={
        blocker.state === 'blocked'
      }
      onHide={keepEditing}
      header="¿Salir sin guardar?"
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

        <p>

          Tienes información o fotografías sin
          guardar. Si sales ahora, perderás
          los cambios realizados.

        </p>

        <div className="gm-unsaved-actions">

          <button
            type="button"
            className="gm-unsaved-continue"
            onClick={keepEditing}
            autoFocus
          >

            Seguir editando

          </button>

          <button
            type="button"
            className="gm-unsaved-discard"
            onClick={discardChanges}
          >

            Salir sin guardar

          </button>

        </div>

      </div>

    </Dialog>

  );

}