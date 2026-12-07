import { donacionModel } from '../models/donacion.model.js';
import { marcarVencidas } from '../services/entregas.service.js';
import { ok } from '../utils/respuesta.js';

export const listar = async (req, res, next) => {
  try {
    await marcarVencidas();
    ok(res, await donacionModel.inventario());
  } catch (error) {
    next(error);
  }
};

export const alertas = async (req, res, next) => {
  try {
    await marcarVencidas();
    const items = await donacionModel.inventario();
    ok(res, items.filter((i) => i.alerta !== 'ok'));
  } catch (error) {
    next(error);
  }
};
