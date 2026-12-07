import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { useAuth } from './context/AppContext.jsx';
import { Cargando, ErrorFallback, Layout } from './components/Comunes.jsx';

const pagina = (cargador, nombre) => lazy(() => cargador().then((modulo) => ({ default: modulo[nombre] })));
const publicas = () => import('./pages/Publicas.jsx');
const voluntario = () => import('./pages/Voluntario.jsx');
const administrador = () => import('./pages/Administrador.jsx');

const Inicio = pagina(publicas, 'Inicio');
const Login = pagina(publicas, 'Login');
const Registro = pagina(publicas, 'Registro');
const OlvidePassword = pagina(publicas, 'OlvidePassword');
const DonacionForm = pagina(publicas, 'DonacionForm');
const PostulacionForm = pagina(publicas, 'PostulacionForm');
const Entregas = pagina(voluntario, 'Entregas');
const RegistroDonaciones = pagina(voluntario, 'RegistroDonaciones');
const Peticiones = pagina(administrador, 'Peticiones');
const Reportes = pagina(administrador, 'Reportes');
const GestionInventario = pagina(administrador, 'GestionInventario');
const HistorialEntregas = pagina(administrador, 'HistorialEntregas');

const ProtectedRoute = ({ roles }) => {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <Cargando />;
  if (!usuario) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />;
  return <Outlet />;
};

const App = () => (
  <ErrorBoundary FallbackComponent={ErrorFallback}>
    <Suspense fallback={<Cargando />}>
      <Routes>
        <Route element={<Layout><Outlet /></Layout>}>
          <Route path="/" element={<Inicio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/olvide-password" element={<OlvidePassword />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/donar" element={<DonacionForm />} />
            <Route path="/postular" element={<PostulacionForm />} />
          </Route>
          <Route element={<ProtectedRoute roles={['voluntario']} />}>
            <Route path="/voluntario/entregas" element={<Entregas />} />
            <Route path="/voluntario/donaciones" element={<RegistroDonaciones />} />
          </Route>
          <Route element={<ProtectedRoute roles={['administrador']} />}>
            <Route path="/admin/peticiones" element={<Peticiones />} />
            <Route path="/admin/reportes" element={<Reportes />} />
            <Route path="/admin/inventario" element={<GestionInventario />} />
            <Route path="/admin/historial" element={<HistorialEntregas />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  </ErrorBoundary>
);

export default App;
