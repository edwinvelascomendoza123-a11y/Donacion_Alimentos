import { useEffect, useId, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { API_ORIGEN, mensajeDeError, usuariosApi } from '../api/api.js';

export const TIPOS = ['Granos y cereales', 'Lácteos', 'Enlatados', 'Frutas y verduras', 'Panadería', 'Aceites y condimentos', 'Otro'];
export const UNIDADES = ['unidades', 'kg', 'litros', 'paquetes', 'latas'];

export const hoyISO = () => {
  const ahora = new Date();
  return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const formatearFecha = (valor) =>
  valor ? new Date(String(valor).length === 10 ? `${valor}T00:00:00` : valor).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const useFormulario = (inicial) => {
  const [form, setForm] = useState(inicial);
  const cambiar = (e) => setForm((actual) => ({ ...actual, [e.target.name]: e.target.value }));
  const reiniciar = () => setForm(inicial);
  return { form, setForm, cambiar, reiniciar };
};

export const Boton = ({ variante = 'primaria', cargando = false, disabled, to, state, children, type = 'button', ...resto }) => {
  const clase = `btn btn-${variante}`;
  if (to) return <Link className={clase} to={to} state={state} {...resto}>{children}</Link>;
  return (
    <button type={type} className={clase} disabled={disabled || cargando} aria-busy={cargando} {...resto}>
      {cargando ? 'Procesando…' : children}
    </button>
  );
};

export const Campo = ({ label, name, as = 'input', ayuda, error, children, ...resto }) => {
  const id = useId();
  const Elemento = as;
  return (
    <div className={`campo ${error ? 'campo-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <Elemento id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={error || ayuda ? `${id}-ayuda` : undefined} {...resto}>
        {children}
      </Elemento>
      {(error || ayuda) && <small id={`${id}-ayuda`} className={error ? 'texto-error' : 'texto-ayuda'}>{error || ayuda}</small>}
    </div>
  );
};

export const Cargando = ({ texto = 'Cargando…' }) => (
  <div className="estado" role="status"><span className="spinner" aria-hidden="true" />{texto}</div>
);

export const EstadoVacio = ({ titulo, texto, children }) => (
  <div className="estado estado-vacio">
    <strong>{titulo}</strong>
    {texto && <p>{texto}</p>}
    {children}
  </div>
);

export const MensajeError = ({ mensaje, errores = [], titulo, reintentar }) => (
  <div className="aviso" role="alert">
    {titulo && <strong>{titulo}</strong>}
    <p>{mensaje}</p>
    {errores.length > 0 && (
      <ul>{errores.map((e, i) => <li key={i}>{e.mensaje}</li>)}</ul>
    )}
    {reintentar && <Boton variante="secundaria" onClick={reintentar}>Reintentar</Boton>}
  </div>
);

export const Insignia = ({ alerta }) => {
  const texto = { vencido: 'Vencido', por_vencer: 'Por vencer', ok: 'Vigente' }[alerta] || alerta;
  return <span className={`insignia insignia-${alerta}`}>{texto}</span>;
};

export const PerfilMini = () => {
  const { usuario, logout, refrescarUsuario } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [subiendo, setSubiendo] = useState(false);

  useEffect(() => {
    usuariosApi.estadisticasMias().then(setStats).catch(() => setStats(null));
  }, [usuario?.id]);

  const iniciales = `${usuario.nombre?.[0] || ''}${usuario.apellido?.[0] || ''}`.toUpperCase();
  const cambiarFoto = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendo(true);
    try {
      await usuariosApi.actualizarFoto(archivo);
      await refrescarUsuario();
      toast.exito('Foto actualizada');
    } catch (error) {
      toast.error(mensajeDeError(error).message);
    } finally {
      setSubiendo(false);
      e.target.value = '';
    }
  };
  const salir = () => {
    logout();
    navigate('/');
  };

  return (
    <details className="perfil">
      <summary aria-label="Abrir perfil">
        <Avatar usuario={usuario} iniciales={iniciales} />
        <span className="perfil-nombre">{usuario.nombre}</span>
      </summary>
      <div className="perfil-panel">
        <p><strong>{usuario.nombre} {usuario.apellido}</strong><br /><span className="texto-ayuda">{usuario.correo} · {usuario.rol}</span></p>
        {stats && (
          <dl className="perfil-stats">
            <div><dt>Donaciones este año</dt><dd>{stats.total_donaciones}</dd></div>
            <div><dt>Unidades donadas</dt><dd>{stats.total_unidades}</dd></div>
          </dl>
        )}
        <label className="btn btn-secundaria btn-chico">
          {subiendo ? 'Subiendo…' : 'Actualizar foto'}
          <input type="file" accept="image/*" onChange={cambiarFoto} hidden />
        </label>
        <Boton variante="secundaria" onClick={salir}>Cerrar sesión</Boton>
      </div>
    </details>
  );
};

const Avatar = ({ usuario, iniciales }) =>
  usuario.foto_url ? (
    <img className="avatar" src={`${API_ORIGEN}${usuario.foto_url}`} alt="" />
  ) : (
    <span className="avatar avatar-iniciales" aria-hidden="true">{iniciales}</span>
  );

export const Header = () => {
  const { usuario, cambiarRol } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const irAlInicio = (e) => {
    e.preventDefault();
    if (location.pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' });
    else navigate('/');
  };
  const irApoyo = () => {
    if (location.pathname === '/') document.getElementById('apoyo')?.scrollIntoView({ behavior: 'smooth' });
    else navigate('/#apoyo');
  };
  const alternarRol = async (rol) => {
    if (!usuario) return navigate('/login', { state: { from: '/' } });
    try {
      await cambiarRol(rol);
      navigate(rol === 'voluntario' ? '/voluntario/entregas' : '/');
      toast.exito(rol === 'voluntario' ? 'Ahora actúas como voluntario' : 'Volviste al rol de donador');
    } catch (error) {
      toast.error(mensajeDeError(error).message);
    }
  };

  const rol = usuario?.rol;
  return (
    <header className="cabecera">
      <div className="contenedor cabecera-interna">
        <a href="/" className="logo" onClick={irAlInicio}>
          <span className="logo-marca" aria-hidden="true" />Banco Alimentario
        </a>
        <nav className="nav" aria-label="Principal">
          {!usuario && <NavLink to="/login">Iniciar sesión</NavLink>}
          {rol === 'voluntario' && (
            <>
              <NavLink to="/voluntario/entregas">Entregas</NavLink>
              <NavLink to="/voluntario/donaciones">Registro de donaciones</NavLink>
              <button type="button" className="nav-boton" onClick={() => alternarRol('donador')}>Donador</button>
            </>
          )}
          {rol !== 'voluntario' && <button type="button" className="nav-boton" onClick={irApoyo}>Ayuda solidaria</button>}
          {rol === 'administrador' && (
            <>
              <NavLink to="/admin/peticiones">Peticiones</NavLink>
              <NavLink to="/admin/reportes">Reportes</NavLink>
              <NavLink to="/admin/inventario">Gestión del inventario</NavLink>
            </>
          )}
          {(!usuario || rol === 'donador') && <button type="button" className="nav-boton" onClick={() => alternarRol('voluntario')}>Ser voluntario</button>}
        </nav>
        {usuario && <PerfilMini />}
      </div>
    </header>
  );
};

export const Footer = () => (
  <footer className="pie">
    <div className="contenedor">
      <p>Banco Alimentario · Donamos, controlamos y entregamos alimentos a familias que lo necesitan.</p>
    </div>
  </footer>
);

export const Layout = ({ children }) => (
  <>
    <a className="saltar" href="#contenido">Saltar al contenido</a>
    <Header />
    <main id="contenido" className="contenedor principal">{children}</main>
    <Footer />
  </>
);

export const ErrorFallback = ({ resetErrorBoundary }) => (
  <div className="contenedor principal">
    <MensajeError titulo="Algo salió mal" mensaje="La pantalla no se pudo mostrar. Intenta de nuevo." />
    <Boton onClick={resetErrorBoundary}>Reintentar</Boton>
  </div>
);
