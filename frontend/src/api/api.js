import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const API_ORIGEN = baseURL.replace(/\/api\/?$/, '');

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export const mensajeDeError = (error) => {
  if (!error?.response) return { message: 'No se pudo conectar con el servidor. Revisa tu conexión.', errors: [], status: 0 };
  const { status, data } = error.response;
  let message = data?.message || 'Ocurrió un error inesperado';
  if (status === 403) message = 'No tienes permiso para realizar esta acción';
  if (status >= 500) message = 'Ocurrió un problema en el servidor. Inténtalo de nuevo más tarde.';
  return { message, errors: data?.errors || [], status };
};

export const errorDe = (errors, campo) => errors?.find((e) => e.campo === campo)?.mensaje;

const datos = (respuesta) => respuesta.data.data;
const get = (url, params) => api.get(url, { params }).then(datos);
const post = (url, cuerpo) => api.post(url, cuerpo).then(datos);
const put = (url, cuerpo) => api.put(url, cuerpo).then(datos);
const patch = (url, cuerpo) => api.patch(url, cuerpo).then(datos);
const del = (url) => api.delete(url).then(datos);

export const authApi = {
  login: (credenciales) => post('/auth/login', credenciales),
  register: (cuerpo) => post('/auth/register', cuerpo),
  forgotPassword: (correo) => api.post('/auth/forgot-password', { correo }).then((r) => r.data.message),
  me: () => get('/auth/me'),
  cambiarRol: (rol) => patch('/auth/rol', { rol }),
};
export const donacionesApi = {
  listar: (params) => get('/donaciones', params),
  listarMias: () => get('/donaciones/mias'),
  obtenerPorId: (id) => get(`/donaciones/${id}`),
  crear: (cuerpo) => post('/donaciones', cuerpo),
  actualizar: (id, cuerpo) => put(`/donaciones/${id}`, cuerpo),
  eliminar: (id) => del(`/donaciones/${id}`),
  recibir: (id) => patch(`/donaciones/${id}/recibir`),
};
export const solicitudesApi = {
  crear: (cuerpo) => post('/solicitudes', cuerpo),
  listar: (estado) => get('/solicitudes', { estado }),
  listarAsignadas: () => get('/solicitudes/asignadas'),
  aprobar: (id, voluntario_id) => patch(`/solicitudes/${id}/aprobar`, voluntario_id ? { voluntario_id } : {}),
  rechazar: (id, motivo) => patch(`/solicitudes/${id}/rechazar`, { motivo }),
};
export const inventarioApi = {
  listar: () => get('/inventario'),
  alertas: () => get('/inventario/alertas'),
};
export const entregasApi = {
  crear: (cuerpo) => post('/entregas', cuerpo),
  recientes: () => get('/entregas/recientes'),
  historial: (page, limit) => get('/entregas/historial', { page, limit }),
  mias: () => get('/entregas/mias'),
};
export const beneficiariosApi = {
  listar: (params) => get('/beneficiarios', params),
  obtenerPorId: (id) => get(`/beneficiarios/${id}`),
  crear: (cuerpo) => post('/beneficiarios', cuerpo),
  actualizar: (id, cuerpo) => put(`/beneficiarios/${id}`, cuerpo),
  eliminar: (id) => del(`/beneficiarios/${id}`),
};
export const reportesApi = {
  resumen: () => get('/reportes/resumen'),
  porVencer: () => get('/reportes/por-vencer'),
  entregasPorMes: () => get('/reportes/entregas-por-mes'),
};
export const publicoApi = {
  estadisticas: () => get('/publico/estadisticas'),
  sedes: () => get('/publico/sedes'),
  datosCuriosos: () => get('/publico/datos-curiosos'),
};
export const usuariosApi = {
  estadisticasMias: () => get('/usuarios/me/estadisticas'),
  actualizarFoto: (archivo) => {
    const formulario = new FormData();
    formulario.append('foto', archivo);
    return api.patch('/usuarios/me/foto', formulario).then(datos);
  },
  listarPorRol: (rol) => get('/usuarios', { rol }),
};
