import { usuarioModel } from '../models/usuario.model.js';
import { datosPublicos } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { ok } from '../utils/respuesta.js';

export const estadisticas = async (req, res, next) => {
  try {
    ok(res, await usuarioModel.estadisticas(req.usuario.id));
  } catch (error) {
    next(error);
  }
};

export const actualizarFoto = async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('Selecciona una imagen en el campo "foto"', 400);
    const usuario = await usuarioModel.actualizarFoto(req.usuario.id, `/uploads/${req.file.filename}`);
    ok(res, datosPublicos(usuario), 'Foto actualizada');
  } catch (error) {
    next(error);
  }
};

export const listar = async (req, res, next) => {
  try {
    const rol = ['donador', 'voluntario', 'administrador'].includes(req.query.rol) ? req.query.rol : 'voluntario';
    ok(res, await usuarioModel.listarPorRol(rol));
  } catch (error) {
    next(error);
  }
};
