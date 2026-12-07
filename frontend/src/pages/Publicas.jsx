import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { donacionesApi, mensajeDeError, errorDe, publicoApi, solicitudesApi, authApi } from '../api/api.js';
import { Boton, Campo, Cargando, EstadoVacio, MensajeError, TIPOS, UNIDADES, hoyISO, useFormulario } from '../components/Comunes.jsx';

const InicioVoluntario = lazy(() => import('./Voluntario.jsx').then((m) => ({ default: m.InicioVoluntario })));
const InicioAdmin = lazy(() => import('./Administrador.jsx').then((m) => ({ default: m.InicioAdmin })));

const Ilustracion = () => (
  <svg className="ilustracion" viewBox="0 0 360 280" role="img" aria-label="Una mesa compartida con un pan, un cuenco y una casa">
    <rect x="30" y="214" width="300" height="12" rx="6" fill="var(--c4)" />
    <rect x="60" y="226" width="12" height="46" fill="var(--c3)" />
    <rect x="288" y="226" width="12" height="46" fill="var(--c3)" />
    <path d="M80 158h104a52 52 0 0 1-104 0z" fill="var(--c5)" />
    <path d="M96 150c0-22 16-30 36-30s36 8 36 30z" fill="var(--c6)" />
    <ellipse cx="248" cy="196" rx="44" ry="18" fill="var(--c6)" />
    <path d="M206 196c0-26 18-40 42-40s42 14 42 40z" fill="var(--c5)" />
    <path d="M232 178l32 0M236 188l24 0" stroke="var(--c2)" strokeWidth="4" strokeLinecap="round" />
    <path d="M180 100l60-48 60 48v26H180z" fill="var(--c3)" stroke="var(--c5)" strokeWidth="3" />
    <rect x="228" y="100" width="24" height="26" fill="var(--c6)" />
    <path d="M110 70c-8-14 12-22 20-8 8-14 28-6 20 8-6 10-20 18-20 18s-14-8-20-18z" fill="var(--c6)" />
  </svg>
);

const Landing = () => {
  const { usuario } = useAuth();
  const location = useLocation();
  const [estadisticas, setEstadisticas] = useState(null);
  const [sedes, setSedes] = useState([]);
  const [dato, setDato] = useState('');

  useEffect(() => {
    publicoApi.estadisticas().then(setEstadisticas).catch(() => {});
    publicoApi.sedes().then(setSedes).catch(() => {});
    publicoApi.datosCuriosos().then((lista) => lista.length && setDato(lista[Math.floor(Math.random() * lista.length)].texto)).catch(() => {});
  }, []);

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [location.hash]);

  return (
    <>
      <section className="hero">
        <div className="hero-texto">
          <h1>Tu mesa puede ser la de otra familia</h1>
          <p className="lead">
            Recibimos donaciones de alimentos, controlamos qué hay en inventario y qué está por vencer, y lo entregamos a las familias que más lo necesitan.
          </p>
          <div className="acciones">
            <Boton to={usuario ? '/donar' : '/login'} state={{ from: '/donar' }}>¿Quieres apoyar?</Boton>
            <Boton to="/registro" variante="secundaria" hidden={Boolean(usuario)}>Crear cuenta</Boton>
          </div>
          {estadisticas && (
            <dl className="estadisticas">
              <div><dd>{Number(estadisticas.personas_en_calle).toLocaleString('es-ES')}</dd><dt>personas en situación de calle</dt></div>
              <div><dd>{estadisticas.familias_ayudadas}</dd><dt>familias ayudadas</dt></div>
              <div><dd>{estadisticas.donaciones_recibidas}</dd><dt>donaciones recibidas</dt></div>
            </dl>
          )}
        </div>
        <Ilustracion />
      </section>

      <section className="seccion">
        <h2>Cómo funciona</h2>
        <ol className="pasos">
          <li><strong>Dona</strong> Registra los alimentos que quieres compartir y llévalos a una de nuestras sedes.</li>
          <li><strong>Recibimos</strong> Un voluntario confirma la recepción y el alimento entra al inventario.</li>
          <li><strong>Entregamos</strong> Las familias aprobadas reciben productos vigentes, sin repetir entregas seguidas.</li>
        </ol>
      </section>

      <section id="apoyo" className="seccion panel panel-destacado">
        <h2>¿Tu familia necesita una mano?</h2>
        <p>Cuéntanos tu situación. Un administrador revisará tu solicitud y, si se aprueba, un voluntario te entregará alimentos.</p>
        {dato && <p className="dato"><strong>Dato curioso:</strong> {dato}</p>}
        <Boton to={usuario ? '/postular' : '/login'} state={{ from: '/postular' }}>Postular aquí</Boton>
      </section>

      <section className="seccion">
        <h2>Dónde llevar tu donación</h2>
        {sedes.length === 0 ? (
          <EstadoVacio titulo="Aún no hay sedes publicadas" />
        ) : (
          <div className="rejilla">
            {sedes.map((s) => (
              <article key={s.id} className="panel">
                <h3>{s.nombre}</h3>
                <p>{s.direccion}</p>
                <p className="texto-ayuda">{s.horario}</p>
                <p className="texto-ayuda">Tel. {s.telefono}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
};

export const Inicio = () => {
  const { usuario } = useAuth();
  if (usuario?.rol === 'voluntario') return <Suspense fallback={<Cargando />}><InicioVoluntario /></Suspense>;
  if (usuario?.rol === 'administrador') return <Suspense fallback={<Cargando />}><InicioAdmin /></Suspense>;
  return <Landing />;
};

const FormularioSesion = ({ titulo, children, pie }) => (
  <section className="formulario-centrado">
    <h1>{titulo}</h1>
    {children}
    <div className="pie-formulario">{pie}</div>
  </section>
);

export const Login = () => {
  const { login, usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { form, cambiar } = useFormulario({ usuario: '', password: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario) navigate(location.state?.from || '/', { replace: true });
  }, [usuario]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await login(form.usuario.trim(), form.password);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <FormularioSesion
      titulo="Iniciar sesión"
      pie={<><Link to="/olvide-password">¿Olvidaste tu contraseña?</Link><span>¿No tienes cuenta? <Link to="/registro">Regístrate</Link></span></>}
    >
      <form onSubmit={enviar} noValidate className="formulario">
        {error && <MensajeError mensaje={error.message} errores={error.errors} />}
        <Campo label="Usuario o correo" name="usuario" value={form.usuario} onChange={cambiar} autoComplete="username" error={errorDe(error?.errors, 'usuario')} />
        <Campo label="Contraseña" name="password" type="password" value={form.password} onChange={cambiar} autoComplete="current-password" error={errorDe(error?.errors, 'password')} />
        <Boton type="submit" cargando={enviando}>Entrar</Boton>
      </form>
    </FormularioSesion>
  );
};

export const Registro = () => {
  const { registrar, usuario } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { form, cambiar } = useFormulario({ nombre: '', apellido: '', correo: '', password: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario) navigate('/', { replace: true });
  }, [usuario]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await registrar({ ...form, nombre: form.nombre.trim(), apellido: form.apellido.trim(), correo: form.correo.trim() });
      toast.exito('Cuenta creada. ¡Bienvenido!');
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <FormularioSesion titulo="Crear cuenta" pie={<span>¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></span>}>
      <form onSubmit={enviar} noValidate className="formulario">
        {error && <MensajeError mensaje={error.message} />}
        <Campo label="Nombre" name="nombre" value={form.nombre} onChange={cambiar} error={errorDe(error?.errors, 'nombre')} />
        <Campo label="Apellido" name="apellido" value={form.apellido} onChange={cambiar} error={errorDe(error?.errors, 'apellido')} />
        <Campo label="Correo" name="correo" type="email" value={form.correo} onChange={cambiar} error={errorDe(error?.errors, 'correo')} />
        <Campo label="Contraseña" name="password" type="password" value={form.password} onChange={cambiar} autoComplete="new-password"
          ayuda="Mínimo 8 caracteres, con letras y números." error={errorDe(error?.errors, 'password')} />
        <Boton type="submit" cargando={enviando}>Crear cuenta</Boton>
      </form>
    </FormularioSesion>
  );
};

export const OlvidePassword = () => {
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setMensaje('');
    setEnviando(true);
    try {
      setMensaje(await authApi.forgotPassword(correo.trim()));
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <FormularioSesion titulo="Recuperar contraseña" pie={<Link to="/login">Volver a iniciar sesión</Link>}>
      <form onSubmit={enviar} noValidate className="formulario">
        {mensaje && <div className="aviso aviso-ok" role="status">{mensaje}</div>}
        {error && <MensajeError mensaje={error.message} />}
        <Campo label="Correo de tu cuenta" name="correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)}
          ayuda="Te enviaremos una contraseña temporal." error={errorDe(error?.errors, 'correo')} />
        <Boton type="submit" cargando={enviando}>Enviar contraseña temporal</Boton>
      </form>
    </FormularioSesion>
  );
};

export const DonacionForm = () => {
  const { usuario } = useAuth();
  const toast = useToast();
  const { form, cambiar, reiniciar } = useFormulario({
    nombre_donante: `${usuario.nombre} ${usuario.apellido}`.trim(),
    producto: '', tipo: TIPOS[0], cantidad: '', unidad: UNIDADES[0], fecha_vencimiento: '', descripcion: '',
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [exito, setExito] = useState(false);
  const [sedes, setSedes] = useState([]);

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await donacionesApi.crear({ ...form, cantidad: form.cantidad === '' ? '' : Number(form.cantidad) });
      setExito(true);
      toast.exito('Donación registrada');
      setSedes(await publicoApi.sedes().catch(() => []));
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  if (exito) {
    return (
      <section className="formulario-ancho">
        <h1>¡Gracias por tu donación!</h1>
        <p className="lead">Tu aporte ya está registrado. Llévalo a una de estas sedes para que un voluntario confirme la recepción.</p>
        <div className="rejilla">
          {sedes.map((s) => (
            <article key={s.id} className="panel">
              <h3>{s.nombre}</h3>
              <p>{s.direccion}</p>
              <p className="texto-ayuda">{s.horario}</p>
              <p className="texto-ayuda">Tel. {s.telefono}</p>
            </article>
          ))}
        </div>
        <div className="acciones">
          <Boton onClick={() => { reiniciar(); setExito(false); }}>Registrar otra donación</Boton>
          <Boton to="/" variante="secundaria">Volver al inicio</Boton>
        </div>
      </section>
    );
  }

  return (
    <section className="formulario-ancho">
      <h1>Registrar una donación</h1>
      <p className="lead">Cuéntanos qué vas a donar. Después te mostraremos dónde llevarlo.</p>
      <form onSubmit={enviar} noValidate className="formulario formulario-doble">
        {error && <div className="span-2"><MensajeError mensaje={error.message} /></div>}
        <Campo label="Nombre del donante" name="nombre_donante" value={form.nombre_donante} onChange={cambiar} error={errorDe(error?.errors, 'nombre_donante')} />
        <Campo label="Producto" name="producto" value={form.producto} onChange={cambiar} placeholder="Ej. Arroz" error={errorDe(error?.errors, 'producto')} />
        <Campo as="select" label="Tipo" name="tipo" value={form.tipo} onChange={cambiar} error={errorDe(error?.errors, 'tipo')}>
          {TIPOS.map((t) => <option key={t}>{t}</option>)}
        </Campo>
        <Campo label="Cantidad" name="cantidad" type="number" min="1" step="1" value={form.cantidad} onChange={cambiar} error={errorDe(error?.errors, 'cantidad')} />
        <Campo as="select" label="Unidad" name="unidad" value={form.unidad} onChange={cambiar}>
          {UNIDADES.map((u) => <option key={u}>{u}</option>)}
        </Campo>
        <Campo label="Fecha de vencimiento" name="fecha_vencimiento" type="date" min={hoyISO()} value={form.fecha_vencimiento} onChange={cambiar} error={errorDe(error?.errors, 'fecha_vencimiento')} />
        <div className="span-2">
          <Campo as="textarea" rows="3" label="Descripción (opcional)" name="descripcion" maxLength="300" value={form.descripcion} onChange={cambiar} error={errorDe(error?.errors, 'descripcion')} />
        </div>
        <div className="span-2"><Boton type="submit" cargando={enviando}>Registrar donación</Boton></div>
      </form>
    </section>
  );
};

export const PostulacionForm = () => {
  const { usuario } = useAuth();
  const { form, cambiar } = useFormulario({
    nombre: `${usuario.nombre} ${usuario.apellido}`.trim(), direccion: '', correo: usuario.correo || '',
    condiciones: '', miembros_familia: '', ingreso_mensual: '', alimentos_necesarios: '',
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await solicitudesApi.crear({
        ...form,
        miembros_familia: form.miembros_familia === '' ? '' : Number(form.miembros_familia),
        ingreso_mensual: form.ingreso_mensual === '' ? '' : Number(form.ingreso_mensual),
      });
      setEnviada(true);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  if (enviada) {
    return (
      <section className="formulario-centrado">
        <h1>Solicitud enviada</h1>
        <p className="lead">Recibimos tu solicitud. Un administrador la revisará y, si se aprueba, un voluntario se pondrá en contacto contigo.</p>
        <Boton to="/">Volver al inicio</Boton>
      </section>
    );
  }

  return (
    <section className="formulario-ancho">
      <h1>Postular a ayuda alimentaria</h1>
      <p className="lead">Completa los datos de tu familia. Solo pedimos el nombre de la calle, no tu ubicación exacta.</p>
      <form onSubmit={enviar} noValidate className="formulario formulario-doble">
        {error && <div className="span-2"><MensajeError mensaje={error.message} /></div>}
        <Campo label="Nombre" name="nombre" value={form.nombre} onChange={cambiar} error={errorDe(error?.errors, 'nombre')} />
        <Campo label="Dirección (nombre de la calle)" name="direccion" value={form.direccion} onChange={cambiar} error={errorDe(error?.errors, 'direccion')} />
        <Campo label="Correo" name="correo" type="email" value={form.correo} onChange={cambiar} error={errorDe(error?.errors, 'correo')} />
        <Campo label="Miembros de la familia" name="miembros_familia" type="number" min="1" step="1" value={form.miembros_familia} onChange={cambiar} error={errorDe(error?.errors, 'miembros_familia')} />
        <Campo label="Ingreso mensual" name="ingreso_mensual" type="number" min="0" step="any" value={form.ingreso_mensual} onChange={cambiar} error={errorDe(error?.errors, 'ingreso_mensual')} />
        <div className="span-2">
          <Campo as="textarea" rows="3" label="Condiciones en las que vives" name="condiciones" value={form.condiciones} onChange={cambiar} error={errorDe(error?.errors, 'condiciones')} />
        </div>
        <div className="span-2">
          <Campo as="textarea" rows="3" label="Alimentos que necesitas" name="alimentos_necesarios" value={form.alimentos_necesarios} onChange={cambiar} error={errorDe(error?.errors, 'alimentos_necesarios')} />
        </div>
        <div className="span-2"><Boton type="submit" cargando={enviando}>Enviar solicitud</Boton></div>
      </form>
    </section>
  );
};
