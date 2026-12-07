import { usuarioModel } from '../models/usuario.model.js';
import { registrar, iniciarSesion, recuperarPassword, datosPublicos, generarToken } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { ok, creado } from '../utils/respuesta.js';

export const register = async (req, res, next) => {
  try {
    const { nombre, apellido, correo, password } = req.body;
    creado(res, await registrar({ nombre, apellido, correo, password }), 'Cuenta creada correctamente');
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    ok(res, await iniciarSesion(req.body), 'Sesión iniciada');
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    await recuperarPassword(req.body.correo);
    ok(res, null, 'Si el correo está registrado, te enviamos una contraseña temporal.');
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const usuario = await usuarioModel.buscarPorId(req.usuario.id);
    if (!usuario) throw new AppError('La cuenta ya no existe', 401);
    ok(res, datosPublicos(usuario));
  } catch (error) {
    next(error);
  }
};

export const cambiarRol = async (req, res, next) => {
  try {
    const actual = await usuarioModel.buscarPorId(req.usuario.id);
    if (!actual) throw new AppError('La cuenta ya no existe', 401);
    if (actual.rol === 'administrador') throw new AppError('El rol de administrador no se puede cambiar', 403);
    const usuario = await usuarioModel.actualizarRol(actual.id, req.body.rol);
    ok(res, { usuario: datosPublicos(usuario), token: generarToken(usuario) }, 'Rol actualizado');
  } catch (error) {
    next(error);
  }
};
