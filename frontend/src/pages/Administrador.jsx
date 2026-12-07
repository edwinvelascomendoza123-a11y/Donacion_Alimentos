import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/AppContext.jsx';
import { donacionesApi, entregasApi, errorDe, mensajeDeError, reportesApi, solicitudesApi, usuariosApi } from '../api/api.js';
import { Boton, Campo, Cargando, EstadoVacio, Insignia, MensajeError, TIPOS, UNIDADES, formatearFecha, hoyISO, useFormulario } from '../components/Comunes.jsx';

const TablaEntregas = ({ entregas }) => (
  <div className="tabla-wrap">
    <table>
      <thead><tr><th>Fecha</th><th>Familia</th><th>Producto</th><th>Cantidad</th><th>Voluntario</th></tr></thead>
      <tbody>
        {entregas.map((e) => (
          <tr key={e.id}>
            <td>{formatearFecha(e.fecha_entrega)}</td><td>{e.familia}</td><td>{e.producto}</td><td>{e.cantidad} {e.unidad}</td><td>{e.voluntario}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const InicioAdmin = () => {
  const [entregas, setEntregas] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    setError('');
    Promise.all([entregasApi.recientes(), reportesApi.resumen()])
      .then(([e, r]) => { setEntregas(e); setResumen(r); })
      .catch((err) => setError(mensajeDeError(err).message));
  }, []);
  useEffect(cargar, [cargar]);

  return (
    <>
      <h1>Bienvenido nuevamente</h1>
      <p className="lead">Esto es lo más importante de hoy.</p>
      {error && <MensajeError mensaje={error} reintentar={cargar} />}
      {!error && !resumen && <Cargando />}
      {resumen && (
        <dl className="estadisticas estadisticas-panel">
          <div><dd>{resumen.solicitudes_pendientes}</dd><dt>solicitudes pendientes</dt></div>
          <div><dd>{resumen.productos_por_vencer}</dd><dt>productos por vencer</dt></div>
          <div><dd>{resumen.donaciones_vencidas}</dd><dt>donaciones vencidas</dt></div>
          <div><dd>{resumen.unidades_disponibles}</dd><dt>unidades disponibles</dt></div>
        </dl>
      )}
      <section id="apoyo" className="seccion">
        <h2>Ayuda solidaria</h2>
        <p>Revisa las peticiones de las familias y asígnales un voluntario.</p>
        <Boton to="/admin/peticiones">Ver peticiones</Boton>
      </section>
      <section className="seccion">
        <div className="fila-titulo">
          <h2>Entregas de las últimas dos semanas</h2>
          <Link to="/admin/historial">Ver historial completo</Link>
        </div>
        {entregas?.length === 0 && <EstadoVacio titulo="Sin entregas recientes" texto="Las entregas de los últimos 14 días aparecerán aquí." />}
        {entregas?.length > 0 && <TablaEntregas entregas={entregas} />}
      </section>
    </>
  );
};

const TarjetaSolicitud = ({ s, voluntarios, alResolver }) => {
  const toast = useToast();
  const [modo, setModo] = useState(null);
  const [voluntarioId, setVoluntarioId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const ejecutar = async (accion, mensaje) => {
    setError(null);
    setEnviando(true);
    try {
      await accion();
      toast.exito(mensaje);
      alResolver();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <article className="panel">
      <div className="fila-titulo">
        <h3>{s.nombre}</h3>
        <span className={`insignia insignia-estado-${s.estado}`}>{s.estado}</span>
      </div>
      <dl className="detalle">
        <div><dt>Dirección</dt><dd>{s.direccion}</dd></div>
        <div><dt>Correo</dt><dd>{s.correo}</dd></div>
        <div><dt>Miembros</dt><dd>{s.miembros_familia}</dd></div>
        <div><dt>Ingreso mensual</dt><dd>{s.ingreso_mensual}</dd></div>
        <div><dt>Condiciones</dt><dd>{s.condiciones}</dd></div>
        <div><dt>Alimentos necesarios</dt><dd>{s.alimentos_necesarios}</dd></div>
        {s.voluntario_nombre && <div><dt>Voluntario</dt><dd>{s.voluntario_nombre}</dd></div>}
        {s.motivo_rechazo && <div><dt>Motivo del rechazo</dt><dd>{s.motivo_rechazo}</dd></div>}
      </dl>
      {error && <MensajeError mensaje={error.message} errores={error.errors} />}
      {s.estado === 'pendiente' && !modo && (
        <div className="acciones">
          <Boton onClick={() => setModo('aprobar')}>Aceptar</Boton>
          <Boton variante="secundaria" onClick={() => setModo('rechazar')}>Rechazar</Boton>
        </div>
      )}
      {modo === 'aprobar' && (
        <div className="formulario">
          <Campo as="select" label="Voluntario asignado" name="voluntario" value={voluntarioId} onChange={(e) => setVoluntarioId(e.target.value)}>
            <option value="">Asignación automática (quien tenga menos solicitudes)</option>
            {voluntarios.map((v) => <option key={v.id} value={v.id}>{v.nombre} {v.apellido} · {v.solicitudes_asignadas} asignadas</option>)}
          </Campo>
          <div className="acciones">
            <Boton cargando={enviando} onClick={() => ejecutar(() => solicitudesApi.aprobar(s.id, voluntarioId || undefined), 'Solicitud aprobada')}>Confirmar aprobación</Boton>
            <Boton variante="secundaria" onClick={() => setModo(null)}>Cancelar</Boton>
          </div>
        </div>
      )}
      {modo === 'rechazar' && (
        <div className="formulario">
          <Campo as="textarea" rows="3" label="Motivo del rechazo (se enviará por correo)" name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}
            ayuda="Mínimo 10 caracteres." error={errorDe(error?.errors, 'motivo')} />
          <div className="acciones">
            <Boton cargando={enviando} onClick={() => ejecutar(() => solicitudesApi.rechazar(s.id, motivo), 'Solicitud rechazada')}>Confirmar rechazo</Boton>
            <Boton variante="secundaria" onClick={() => setModo(null)}>Cancelar</Boton>
          </div>
        </div>
      )}
    </article>
  );
};

export const Peticiones = () => {
  const [estado, setEstado] = useState('pendiente');
  const [solicitudes, setSolicitudes] = useState(null);
  const [voluntarios, setVoluntarios] = useState([]);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    setError('');
    setSolicitudes(null);
    Promise.all([solicitudesApi.listar(estado || undefined), usuariosApi.listarPorRol('voluntario')])
      .then(([s, v]) => { setSolicitudes(s); setVoluntarios(v); })
      .catch((e) => setError(mensajeDeError(e).message));
  }, [estado]);
  useEffect(cargar, [cargar]);

  return (
    <>
      <h1>Peticiones</h1>
      <p className="lead">Acepta o rechaza las solicitudes de ayuda alimentaria.</p>
      <div className="barra-filtros">
        <Campo as="select" label="Estado" name="estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="pendiente">Pendientes</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
          <option value="atendida">Atendidas</option>
          <option value="">Todas</option>
        </Campo>
      </div>
      {error && <MensajeError mensaje={error} reintentar={cargar} />}
      {!error && solicitudes === null && <Cargando />}
      {solicitudes?.length === 0 && <EstadoVacio titulo="No hay solicitudes con este estado" />}
      <div className="lista">
        {solicitudes?.map((s) => <TarjetaSolicitud key={s.id} s={s} voluntarios={voluntarios} alResolver={cargar} />)}
      </div>
    </>
  );
};

export const Reportes = () => {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    setError('');
    Promise.all([reportesApi.resumen(), reportesApi.porVencer(), reportesApi.entregasPorMes()])
      .then(([resumen, porVencer, porMes]) => setDatos({ resumen, porVencer, porMes }))
      .catch((e) => setError(mensajeDeError(e).message));
  }, []);
  useEffect(cargar, [cargar]);

  if (error) return <MensajeError mensaje={error} reintentar={cargar} />;
  if (!datos) return <Cargando />;
  const { resumen, porVencer, porMes } = datos;
  const maximo = Math.max(1, ...porMes.map((m) => m.total_unidades));

  return (
    <>
      <h1>Reportes</h1>
      <dl className="estadisticas estadisticas-panel">
        <div><dd>{resumen.donaciones_total}</dd><dt>donaciones registradas</dt></div>
        <div><dd>{resumen.unidades_disponibles}</dd><dt>unidades disponibles</dt></div>
        <div><dd>{resumen.entregas_total}</dd><dt>entregas realizadas</dt></div>
        <div><dd>{resumen.familias_atendidas}</dd><dt>familias atendidas</dt></div>
        <div><dd>{resumen.beneficiarios_activos}</dd><dt>beneficiarios activos</dt></div>
        <div><dd>{resumen.solicitudes_pendientes}</dd><dt>solicitudes pendientes</dt></div>
      </dl>

      <section className="seccion">
        <h2>Productos por vencer</h2>
        {porVencer.length === 0 ? (
          <EstadoVacio titulo="No hay productos por vencer" />
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead><tr><th>Producto</th><th>Disponible</th><th>Vence</th><th>Días</th></tr></thead>
              <tbody>
                {porVencer.map((p) => (
                  <tr key={p.id}><td>{p.producto}</td><td>{p.cantidad_disponible} {p.unidad}</td><td>{formatearFecha(p.fecha_vencimiento)}</td><td>{p.dias_para_vencer}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="seccion">
        <h2>Entregas por mes</h2>
        {porMes.length === 0 ? (
          <EstadoVacio titulo="Aún no hay entregas" />
        ) : (
          <ul className="barras">
            {porMes.map((m) => (
              <li key={m.mes}>
                <span className="barra-etiqueta">{m.mes}</span>
                <span className="barra-pista"><span className="barra" style={{ width: `${(m.total_unidades / maximo) * 100}%` }} /></span>
                <span className="barra-valor">{m.total_entregas} entregas · {m.total_unidades} unidades</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

const FORM_VACIO = { nombre_donante: '', producto: '', tipo: TIPOS[0], cantidad: '', cantidad_disponible: '', unidad: UNIDADES[0], fecha_vencimiento: '', descripcion: '' };

export const GestionInventario = () => {
  const toast = useToast();
  const [donaciones, setDonaciones] = useState(null);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({ estado: '', tipo: '' });
  const [editando, setEditando] = useState(null);
  const [confirmarId, setConfirmarId] = useState(null);
  const [errorForm, setErrorForm] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const { form, setForm, cambiar } = useFormulario(FORM_VACIO);

  const cargar = useCallback(() => {
    setError('');
    donacionesApi.listar({ estado: filtros.estado || undefined, tipo: filtros.tipo || undefined })
      .then(setDonaciones)
      .catch((e) => setError(mensajeDeError(e).message));
  }, [filtros]);
  useEffect(cargar, [cargar]);

  const nueva = () => { setEditando('nueva'); setForm(FORM_VACIO); setErrorForm(null); };
  const editar = (d) => {
    setEditando(d.id);
    setErrorForm(null);
    setForm({
      nombre_donante: d.nombre_donante, producto: d.producto, tipo: d.tipo, cantidad: d.cantidad, cantidad_disponible: d.cantidad_disponible,
      unidad: d.unidad, fecha_vencimiento: String(d.fecha_vencimiento).slice(0, 10), descripcion: d.descripcion || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm(null);
    setEnviando(true);
    try {
      const cuerpo = { ...form, cantidad: form.cantidad === '' ? '' : Number(form.cantidad) };
      if (editando === 'nueva') {
        delete cuerpo.cantidad_disponible;
        await donacionesApi.crear(cuerpo);
        toast.exito('Donación creada');
      } else {
        cuerpo.cantidad_disponible = form.cantidad_disponible === '' ? undefined : Number(form.cantidad_disponible);
        await donacionesApi.actualizar(editando, cuerpo);
        toast.exito('Donación actualizada');
      }
      setEditando(null);
      cargar();
    } catch (err) {
      setErrorForm(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  const eliminar = async (id) => {
    try {
      await donacionesApi.eliminar(id);
      toast.exito('Donación eliminada');
      setConfirmarId(null);
      cargar();
    } catch (err) {
      toast.error(mensajeDeError(err).message);
      setConfirmarId(null);
    }
  };

  return (
    <>
      <div className="fila-titulo">
        <h1>Gestión del inventario</h1>
        {!editando && <Boton onClick={nueva}>Nueva donación</Boton>}
      </div>

      {editando && (
        <section className="panel seccion">
          <h2>{editando === 'nueva' ? 'Nueva donación' : 'Editar donación'}</h2>
          <form onSubmit={guardar} noValidate className="formulario formulario-doble">
            {errorForm && <div className="span-2"><MensajeError mensaje={errorForm.message} errores={errorForm.errors} /></div>}
            <Campo label="Nombre del donante" name="nombre_donante" value={form.nombre_donante} onChange={cambiar} error={errorDe(errorForm?.errors, 'nombre_donante')} />
            <Campo label="Producto" name="producto" value={form.producto} onChange={cambiar} error={errorDe(errorForm?.errors, 'producto')} />
            <Campo as="select" label="Tipo" name="tipo" value={form.tipo} onChange={cambiar}>
              {[...new Set([...TIPOS, form.tipo])].map((t) => <option key={t}>{t}</option>)}
            </Campo>
            <Campo as="select" label="Unidad" name="unidad" value={form.unidad} onChange={cambiar}>
              {[...new Set([...UNIDADES, form.unidad])].map((u) => <option key={u}>{u}</option>)}
            </Campo>
            <Campo label="Cantidad total" name="cantidad" type="number" min="1" step="1" value={form.cantidad} onChange={cambiar} error={errorDe(errorForm?.errors, 'cantidad')} />
            {editando !== 'nueva' && (
              <Campo label="Cantidad disponible" name="cantidad_disponible" type="number" min="0" step="1" value={form.cantidad_disponible} onChange={cambiar} />
            )}
            <Campo label="Fecha de vencimiento" name="fecha_vencimiento" type="date" min={editando === 'nueva' ? hoyISO() : undefined} value={form.fecha_vencimiento} onChange={cambiar} error={errorDe(errorForm?.errors, 'fecha_vencimiento')} />
            <div className="span-2"><Campo label="Descripción" name="descripcion" maxLength="300" value={form.descripcion} onChange={cambiar} /></div>
            <div className="span-2 acciones">
              <Boton type="submit" cargando={enviando}>Guardar</Boton>
              <Boton variante="secundaria" onClick={() => setEditando(null)}>Cancelar</Boton>
            </div>
          </form>
        </section>
      )}

      <div className="barra-filtros">
        <Campo as="select" label="Estado" name="estado" value={filtros.estado} onChange={(e) => setFiltros((f) => ({ ...f, estado: e.target.value }))}>
          <option value="">Todos</option>
          <option value="pendiente_recepcion">Pendiente de recepción</option>
          <option value="disponible">Disponible</option>
          <option value="agotada">Agotada</option>
          <option value="vencida">Vencida</option>
        </Campo>
        <Campo as="select" label="Tipo" name="tipo" value={filtros.tipo} onChange={(e) => setFiltros((f) => ({ ...f, tipo: e.target.value }))}>
          <option value="">Todos</option>
          {TIPOS.map((t) => <option key={t}>{t}</option>)}
        </Campo>
      </div>

      {error && <MensajeError mensaje={error} reintentar={cargar} />}
      {!error && donaciones === null && <Cargando />}
      {donaciones?.length === 0 && <EstadoVacio titulo="No hay donaciones con estos filtros" />}
      {donaciones?.length > 0 && (
        <div className="tabla-wrap">
          <table>
            <thead>
              <tr><th>Producto</th><th>Tipo</th><th>Disponible</th><th>Vencimiento</th><th>Estado</th><th>Alerta</th><th /></tr>
            </thead>
            <tbody>
              {donaciones.map((d) => (
                <tr key={d.id}>
                  <td><strong>{d.producto}</strong><br /><span className="texto-ayuda">{d.nombre_donante}</span></td>
                  <td>{d.tipo}</td>
                  <td>{d.cantidad_disponible} / {d.cantidad} {d.unidad}</td>
                  <td>{formatearFecha(d.fecha_vencimiento)}</td>
                  <td>{d.estado.replace('_', ' ')}</td>
                  <td><Insignia alerta={d.alerta} /></td>
                  <td className="celda-acciones">
                    {confirmarId === d.id ? (
                      <>
                        <span>¿Eliminar?</span>
                        <Boton variante="secundaria" onClick={() => eliminar(d.id)}>Sí</Boton>
                        <Boton variante="secundaria" onClick={() => setConfirmarId(null)}>No</Boton>
                      </>
                    ) : (
                      <>
                        <Boton variante="secundaria" onClick={() => editar(d)}>Editar</Boton>
                        <Boton variante="secundaria" onClick={() => setConfirmarId(d.id)}>Eliminar</Boton>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export const HistorialEntregas = () => {
  const [page, setPage] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const limit = 10;

  const cargar = useCallback(() => {
    setError('');
    setResultado(null);
    entregasApi.historial(page, limit).then(setResultado).catch((e) => setError(mensajeDeError(e).message));
  }, [page]);
  useEffect(cargar, [cargar]);

  const paginas = resultado ? Math.max(1, Math.ceil(resultado.total / limit)) : 1;

  return (
    <>
      <h1>Historial de entregas</h1>
      {error && <MensajeError mensaje={error} reintentar={cargar} />}
      {!error && !resultado && <Cargando />}
      {resultado?.items.length === 0 && <EstadoVacio titulo="Todavía no hay entregas registradas" />}
      {resultado?.items.length > 0 && (
        <>
          <TablaEntregas entregas={resultado.items} />
          <nav className="paginacion" aria-label="Paginación">
            <Boton variante="secundaria" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</Boton>
            <span>Página {page} de {paginas} · {resultado.total} entregas</span>
            <Boton variante="secundaria" disabled={page >= paginas} onClick={() => setPage((p) => p + 1)}>Siguiente</Boton>
          </nav>
        </>
      )}
    </>
  );
};
