import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { PrimeReactProvider } from 'primereact/api';

// Estilos de PrimeReact
import 'primereact/resources/themes/lara-dark-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

// Estilos globales
import './index.css';

import App from './App.tsx';

/* =====================================
   CONFIGURACIÓN GLOBAL DE PRIMEREACT
===================================== */

createRoot(
  document.getElementById('root')!
).render(

  <StrictMode>

    <PrimeReactProvider

      value={{

        ripple: true,

        hideOverlaysOnDocumentScrolling: true,

      }}

    >

      <App />

    </PrimeReactProvider>

  </StrictMode>

);