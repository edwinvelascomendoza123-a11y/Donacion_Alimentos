import { entregaModel } from '../models/entrega.model.js';
import { registrarEntrega } from '../services/entregas.service.js';
import { ok, creado } from '../utils/respuesta.js';

export const crear = async (req, res, next) => {
  try {
    const { beneficiario_id, donacion_id, cantidad, solicitud_id, observacion } = req.body;
    const entrega = await registrarEntrega({
      beneficiario_id, donacion_id, cantidad, solicitud_id, observacion, voluntario_id: req.usuario.id,
    });
    creado(res, entrega, 'Entrega registrada correctamente');
  } catch (error) {
    next(error);
  }
};

export const recientes = async (req, res, next) => {
  try {
    ok(res, await entregaModel.recientes());
  } catch (error) {
    next(error);
  }
};

export const historial = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    ok(res, await entregaModel.historial({ page, limit }));
  } catch (error) {
    next(error);
  }
};

export const mias = async (req, res, next) => {
  try {
    ok(res, await entregaModel.mias(req.usuario.id));
  } catch (error) {
    next(error);
  }
};
