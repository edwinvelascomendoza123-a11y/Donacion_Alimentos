import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/api.js';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem('token')));
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    authApi
      .me()
      .then(setUsuario)
      .catch(() => {
        localStorage.removeItem('token');
        setToken(null);
      })
      .finally(() => setCargando(false));
  }, []);

  const guardarSesion = useCallback(({ token: nuevo, usuario: datos }) => {
    localStorage.setItem('token', nuevo);
    setToken(nuevo);
    setUsuario(datos);
  }, []);

  const login = useCallback(async (identificador, password) => {
    const sesion = await authApi.login({ usuario: identificador, password });
    guardarSesion(sesion);
    return sesion.usuario;
  }, [guardarSesion]);

  const registrar = useCallback(async (datos) => {
    const sesion = await authApi.register(datos);
    guardarSesion(sesion);
    return sesion.usuario;
  }, [guardarSesion]);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUsuario(null);
  }, []);

  const cambiarRol = useCallback(async (rol) => {
    const sesion = await authApi.cambiarRol(rol);
    guardarSesion(sesion);
    return sesion.usuario;
  }, [guardarSesion]);

  const refrescarUsuario = useCallback(async () => setUsuario(await authApi.me()), []);

  const mostrarToast = useCallback((tipo, mensaje) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((actuales) => (actuales.some((t) => t.mensaje === mensaje) ? actuales : [...actuales, { id, tipo, mensaje }]));
    setTimeout(() => setToasts((actuales) => actuales.filter((t) => t.id !== id)), 4500);
  }, []);

  const auth = useMemo(
    () => ({ usuario, token, cargando, login, registrar, logout, cambiarRol, refrescarUsuario }),
    [usuario, token, cargando, login, registrar, logout, cambiarRol, refrescarUsuario]
  );
  const toast = useMemo(
    () => ({ exito: (m) => mostrarToast('exito', m), error: (m) => mostrarToast('error', m) }),
    [mostrarToast]
  );
  const valor = useMemo(() => ({ auth, toast }), [auth, toast]);

  return (
    <AppContext.Provider value={valor}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`}>
            {t.mensaje}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export const useAuth = () => useContext(AppContext).auth;
export const useToast = () => useContext(AppContext).toast;
