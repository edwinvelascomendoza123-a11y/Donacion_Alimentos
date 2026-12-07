import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { beneficiariosApi, donacionesApi, entregasApi, errorDe, inventarioApi, mensajeDeError, solicitudesApi } from '../api/api.js';
import { Boton, Campo, Cargando, EstadoVacio, Insignia, MensajeError, TIPOS, UNIDADES, formatearFecha, hoyISO, useFormulario } from '../components/Comunes.jsx';

export const InicioVoluntario = () => {
  const { usuario } = useAuth();
  const [asignadas, setAsignadas] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(() => {
    setError(null);
    solicitudesApi.listarAsignadas().then(setAsignadas).catch((e) => setError(mensajeDeError(e).message));
  }, []);
  useEffect(cargar, [cargar]);

  return (
    <>
      <h1>Tus primeros pasos, {usuario.nombre}</h1>
      <p className="lead">Estas son las tres tareas principales de un voluntario.</p>
      <div className="rejilla">
        <article className="panel">
          <h3>1. Confirma donaciones recibidas</h3>
          <p>Cuando un donador entregue sus alimentos, confirma la recepción para sumarlos al inventario.</p>
          <Boton to="/voluntario/donaciones" variante="secundaria">Ir al registro de donaciones</Boton>
        </article>
        <article className="panel">
          <h3>2. Revisa tus solicitudes asignadas</h3>
          <p>Aquí verás las familias aprobadas que te tocó atender.</p>
          <Boton to="/voluntario/entregas" variante="secundaria">Ver entregas</Boton>
        </article>
        <article className="panel">
          <h3>3. Registra las entregas</h3>
          <p>Elige la familia, el producto y la cantidad. El sistema revisa vencimiento, stock y fecha de la última entrega.</p>
          <Boton to="/voluntario/entregas" variante="secundaria">Registrar entrega</Boton>
        </article>
      </div>
      <section className="seccion">
        <h2>Solicitudes asignadas pendientes</h2>
        {error && <MensajeError mensaje={error} reintentar={cargar} />}
        {!error && asignadas === null && <Cargando />}
        {asignadas?.length === 0 && <EstadoVacio titulo="No tienes solicitudes asignadas" texto="Cuando un administrador apruebe una solicitud y te la asigne, aparecerá aquí." />}
        {asignadas?.length > 0 && (
          <ul className="lista">
            {asignadas.map((s) => (
              <li key={s.id} className="panel">
                <strong>{s.nombre}</strong> · {s.direccion} · {s.miembros_familia} miembros
                <p className="texto-ayuda">Necesita: {s.alimentos_necesarios}</p>
              </li>
            ))}
          </ul>
        )}
        {asignadas?.length > 0 && <p><Link to="/voluntario/entregas">Registrar entregas →</Link></p>}
      </section>
    </>
  );
};

export const Entregas = () => {
  const toast = useToast();
  const [datos, setDatos] = useState({ asignadas: [], beneficiarios: [], inventario: [], mias: [] });
  const [estado, setEstado] = useState('cargando');
  const [errorCarga, setErrorCarga] = useState('');
  const { form, setForm, cambiar } = useFormulario({ beneficiario_id: '', donacion_id: '', cantidad: '', observacion: '' });
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [asignadas, beneficiarios, inventario, mias] = await Promise.all([
        solicitudesApi.listarAsignadas(), beneficiariosApi.listar({ activo: true }), inventarioApi.listar(), entregasApi.mias(),
      ]);
      setDatos({ asignadas, beneficiarios, inventario, mias });
      setEstado('ok');
    } catch (error) {
      setErrorCarga(mensajeDeError(error).message);
      setEstado('error');
    }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const donacion = datos.inventario.find((d) => String(d.id) === String(form.donacion_id));
  const solicitud = datos.asignadas.find((s) => String(s.beneficiario_id) === String(form.beneficiario_id));

  const elegirFamilia = (s) => {
    setForm((f) => ({ ...f, beneficiario_id: String(s.beneficiario_id) }));
    document.getElementById('form-entrega')?.scrollIntoView({ behavior: 'smooth' });
  };

  const enviar = async (e) => {
    e.preventDefault();
    setAviso(null);
    setEnviando(true);
    try {
      await entregasApi.crear({
        beneficiario_id: Number(form.beneficiario_id) || '',
        donacion_id: Number(form.donacion_id) || '',
        cantidad: form.cantidad === '' ? '' : Number(form.cantidad),
        solicitud_id: solicitud?.id,
        observacion: form.observacion || undefined,
      });
      toast.exito('Entrega registrada correctamente');
      setForm((f) => ({ ...f, cantidad: '', observacion: '' }));
      await cargar();
    } catch (error) {
      setAviso(mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  };

  if (estado === 'cargando') return <Cargando />;
  if (estado === 'error') return <MensajeError mensaje={errorCarga} reintentar={cargar} />;

  return (
    <>
      <h1>Entregas</h1>
      <p className="lead">Registra lo que entregas a cada familia. Se validan vencimiento, stock y fecha de la última entrega.</p>

      <section className="seccion">
        <h2>Solicitudes asignadas</h2>
        {datos.asignadas.length === 0 ? (
          <EstadoVacio titulo="No tienes solicitudes asignadas" texto="Igual puedes registrar entregas eligiendo una familia beneficiaria abajo." />
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead><tr><th>Familia</th><th>Dirección</th><th>Miembros</th><th>Alimentos necesarios</th><th /></tr></thead>
              <tbody>
                {datos.asignadas.map((s) => (
                  <tr key={s.id}>
                    <td>{s.nombre}</td><td>{s.direccion}</td><td>{s.miembros_familia}</td><td>{s.alimentos_necesarios}</td>
                    <td><Boton variante="secundaria" onClick={() => elegirFamilia(s)}>Entregar</Boton></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="seccion panel" id="form-entrega">
        <h2>Registrar entrega</h2>
        <form onSubmit={enviar} noValidate className="formulario formulario-doble">
          {aviso && (
            <div className="span-2">
              <MensajeError titulo={aviso.status === 409 ? 'Entrega no permitida' : 'No se pudo registrar la entrega'} mensaje={aviso.message} errores={aviso.errors} />
            </div>
          )}
          <Campo as="select" label="Familia beneficiaria" name="beneficiario_id" value={form.beneficiario_id} onChange={cambiar} error={errorDe(aviso?.errors, 'beneficiario_id')}>
            <option value="">Selecciona una familia</option>
            {datos.beneficiarios.map((b) => <option key={b.id} value={b.id}>{b.nombre} · {b.direccion}</option>)}
          </Campo>
          <Campo as="select" label="Donación" name="donacion_id" value={form.donacion_id} onChange={cambiar} error={errorDe(aviso?.errors, 'donacion_id')}>
            <option value="">Selecciona un producto</option>
            {datos.inventario.map((d) => (
              <option key={d.id} value={d.id}>
                {d.producto} · {d.cantidad_disponible} {d.unidad} · vence {formatearFecha(d.fecha_vencimiento)}{d.alerta === 'vencido' ? ' (VENCIDO)' : ''}
              </option>
            ))}
          </Campo>
          {donacion && (
            <div className="span-2 detalle-donacion">
              <span>Disponible: <strong>{donacion.cantidad_disponible} {donacion.unidad}</strong></span>
              <span>Vence: <strong>{formatearFecha(donacion.fecha_vencimiento)}</strong></span>
              <Insignia alerta={donacion.alerta} />
            </div>
          )}
          <Campo label="Cantidad" name="cantidad" type="number" min="1" step="1" value={form.cantidad} onChange={cambiar} error={errorDe(aviso?.errors, 'cantidad')} />
          <Campo label="Observación (opcional)" name="observacion" value={form.observacion} onChange={cambiar} maxLength="300" />
          <div className="span-2"><Boton type="submit" cargando={enviando}>Registrar entrega</Boton></div>
        </form>
      </section>

      <section className="seccion">
        <h2>Mis entregas</h2>
        {datos.mias.length === 0 ? (
          <EstadoVacio titulo="Todavía no registraste entregas" />
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Familia</th><th>Producto</th><th>Cantidad</th></tr></thead>
              <tbody>
                {datos.mias.map((m) => (
                  <tr key={m.id}><td>{formatearFecha(m.fecha_entrega)}</td><td>{m.familia}</td><td>{m.producto}</td><td>{m.cantidad} {m.unidad}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
};

export const RegistroDonaciones = () => {
  const { usuario } = useAuth();
  const toast = useToast();
  const [pendientes, setPendientes] = useState(null);
  const [errorCarga, setErrorCarga] = useState('');
  const [confirmando, setConfirmando] = useState(null);
  const { form, cambiar, reiniciar } = useFormulario({
    nombre_donante: '', producto: '', tipo: TIPOS[0], cantidad: '', unidad: UNIDADES[0], fecha_vencimiento: '', descripcion: '',
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setErrorCarga('');
    donacionesApi.listar({ estado: 'pendiente_recepcion' }).then(setPendientes).catch((e) => setErrorCarga(mensajeDeError(e).message));
  }, []);
  useEffect(cargar, [cargar]);

  const confirmar = async (id) => {
    setConfirmando(id);
    try {
      await donacionesApi.recibir(id);
      toast.exito('Recepción confirmada');
      cargar();
    } catch (e) {
      toast.error(mensajeDeError(e).message);
    } finally {
      setConfirmando(null);
    }
  };

  const registrar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await donacionesApi.crear({ ...form, cantidad: form.cantidad === '' ? '' : Number(form.cantidad) });
      toast.exito('Donación registrada en el inventario');
      reiniciar();
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <h1>Registro de donaciones</h1>
      <p className="lead">Hola, {usuario.nombre}. Confirma las donaciones que llegaron o registra una recibida directamente.</p>

      <section className="seccion">
        <h2>Pendientes de recepción</h2>
        {errorCarga && <MensajeError mensaje={errorCarga} reintentar={cargar} />}
        {!errorCarga && pendientes === null && <Cargando />}
        {pendientes?.length === 0 && <EstadoVacio titulo="No hay donaciones pendientes" texto="Cuando un donador registre una, aparecerá aquí." />}
        {pendientes?.length > 0 && (
          <div className="tabla-wrap">
            <table>
              <thead><tr><th>Donante</th><th>Producto</th><th>Cantidad</th><th>Vence</th><th /></tr></thead>
              <tbody>
                {pendientes.map((d) => (
                  <tr key={d.id}>
                    <td>{d.nombre_donante}</td><td>{d.producto}</td><td>{d.cantidad} {d.unidad}</td><td>{formatearFecha(d.fecha_vencimiento)}</td>
                    <td><Boton cargando={confirmando === d.id} onClick={() => confirmar(d.id)}>Confirmar recepción</Boton></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="seccion panel">
        <h2>Registrar donación recibida directamente</h2>
        <form onSubmit={registrar} noValidate className="formulario formulario-doble">
          {error && <div className="span-2"><MensajeError mensaje={error.message} /></div>}
          <Campo label="Nombre del donante" name="nombre_donante" value={form.nombre_donante} onChange={cambiar} error={errorDe(error?.errors, 'nombre_donante')} />
          <Campo label="Producto" name="producto" value={form.producto} onChange={cambiar} error={errorDe(error?.errors, 'producto')} />
          <Campo as="select" label="Tipo" name="tipo" value={form.tipo} onChange={cambiar}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</Campo>
          <Campo label="Cantidad" name="cantidad" type="number" min="1" step="1" value={form.cantidad} onChange={cambiar} error={errorDe(error?.errors, 'cantidad')} />
          <Campo as="select" label="Unidad" name="unidad" value={form.unidad} onChange={cambiar}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</Campo>
          <Campo label="Fecha de vencimiento" name="fecha_vencimiento" type="date" min={hoyISO()} value={form.fecha_vencimiento} onChange={cambiar} error={errorDe(error?.errors, 'fecha_vencimiento')} />
          <div className="span-2"><Campo label="Descripción (opcional)" name="descripcion" maxLength="300" value={form.descripcion} onChange={cambiar} /></div>
          <div className="span-2"><Boton type="submit" cargando={enviando}>Registrar en inventario</Boton></div>
        </form>
      </section>
    </>
  );
};
