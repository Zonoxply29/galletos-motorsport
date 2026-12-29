import {
  Route,
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
} from 'react-router';

// Control de transiciones
import RouteEffects from './RouteEffects';

// Layouts
import PublicLayout from '../../layouts/PublicLayout';
import AdminLayout from '../../layouts/AdminLayout';

// Vistas públicas
import HomePage from '../../features/home/HomePage';
import CatalogPage from '../../features/catalog/CatalogPage';

// Vistas administrativas
import DashboardPage from '../../features/dashboard/DashboardPage';
import ProductsPage from '../../features/products/ProductsPage';
import InventoryPage from '../../features/inventory/InventoryPage';
import ProductFormPage from '../../features/products/ProductFormPage';

// Componentes comunes
import PlaceholderPage from '../../components/common/PlaceholderPage';

/* =====================================
   CONFIGURACIÓN DEL ROUTER
===================================== */

const router = createBrowserRouter(

  createRoutesFromElements(

    <>

      {/* =====================================
          RUTAS PÚBLICAS
      ===================================== */}

      <Route
        element={
          <>
            <RouteEffects />
            <PublicLayout />
          </>
        }
      >

        <Route
          index
          element={<HomePage />}
        />

        <Route
          path="catalogo"
          element={<CatalogPage />}
        />

        <Route
          path="producto/:slug"
          element={
            <PlaceholderPage
              title="Detalle del producto"
              description="Información y disponibilidad del producto."
            />
          }
        />

        <Route
          path="nosotros"
          element={
            <PlaceholderPage
              title="Nosotros"
              description="Conoce la historia de Galleto's Motorsport."
            />
          }
        />

        <Route
          path="contacto"
          element={
            <PlaceholderPage
              title="Contacto"
              description="Ponte en contacto con nosotros."
            />
          }
        />

        <Route
          path="*"
          element={
            <PlaceholderPage
              title="404 - Página no encontrada"
              description="La página que buscas no está disponible."
            />
          }
        />

      </Route>

      {/* =====================================
          INICIO DE SESIÓN
      ===================================== */}

      <Route
        path="/admin/login"
        element={
          <PlaceholderPage
            title="Iniciar sesión"
            description="Acceso al panel administrativo."
          />
        }
      />

      {/* =====================================
          RUTAS ADMINISTRATIVAS
      ===================================== */}

      <Route
        path="/admin"
        element={<AdminLayout />}
      >

        {/* DASHBOARD */}

        <Route
          index
          element={<DashboardPage />}
        />

        {/* ADMINISTRACIÓN DE PRODUCTOS */}

        <Route
          path="productos"
          element={<ProductsPage />}
        />

        {/* REGISTRAR PRODUCTO */}

        <Route
          path="productos/nuevo"
          element={<ProductFormPage />}
        />

        {/* EDITAR PRODUCTO */}

        <Route
          path="productos/:id/editar"
          element={<ProductFormPage />}
        />

        {/* CONTROL DE INVENTARIO */}

        <Route
          path="inventario"
          element={<InventoryPage />}
        />

        {/* CATEGORÍAS */}

        <Route
          path="categorias"
          element={
            <PlaceholderPage
              title="Categorías"
              description="Organiza tus productos."
            />
          }
        />

        {/* PROMOCIONES */}

        <Route
          path="promociones"
          element={
            <PlaceholderPage
              title="Promociones"
              description="Gestiona las ofertas del sitio web."
            />
          }
        />

        {/* CONFIGURACIÓN */}

        <Route
          path="configuracion"
          element={
            <PlaceholderPage
              title="Configuración"
              description="Administra los datos del negocio."
            />
          }
        />

        {/* RUTA ADMINISTRATIVA NO ENCONTRADA */}

        <Route
          path="*"
          element={
            <PlaceholderPage
              title="Página no encontrada"
              description="Esta sección administrativa no existe."
            />
          }
        />

      </Route>

    </>

  )

);

/* =====================================
   ROUTER PRINCIPAL
===================================== */

export default function AppRouter() {

  return (
    <RouterProvider router={router} />
  );

}