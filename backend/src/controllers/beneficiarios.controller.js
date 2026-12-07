import { beneficiarioModel } from '../models/beneficiario.model.js';
import { AppError } from '../utils/AppError.js';
import { ok, creado } from '../utils/respuesta.js';

const buscar = async (id) => {
  const beneficiario = await beneficiarioModel.obtenerPorId(id);
  if (!beneficiario) throw new AppError('El beneficiario no existe', 404);
  return beneficiario;
};

export const listar = async (req, res, next) => {
  try {
    const activo = req.query.activo === undefined ? undefined : req.query.activo === 'true';
    ok(res, await beneficiarioModel.listar({ activo }));
  } catch (error) {
    next(error);
  }
};

export const obtener = async (req, res, next) => {
  try {
    ok(res, await buscar(req.params.id));
  } catch (error) {
    next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    creado(res, await beneficiarioModel.crear(req.body), 'Beneficiario registrado');
  } catch (error) {
    next(error);
  }
};

export const actualizar = async (req, res, next) => {
  try {
    await buscar(req.params.id);
    ok(res, await beneficiarioModel.actualizar(req.params.id, req.body), 'Beneficiario actualizado');
  } catch (error) {
    next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    await buscar(req.params.id);
    ok(res, await beneficiarioModel.baja(req.params.id), 'Beneficiario dado de baja');
  } catch (error) {
    next(error);
  }
};
