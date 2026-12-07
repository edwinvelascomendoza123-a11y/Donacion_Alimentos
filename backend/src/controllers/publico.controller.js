import { pool } from '../config/db.js';
import { sedeModel } from '../models/sede.model.js';
import { datoModel } from '../models/dato.model.js';
import { ok } from '../utils/respuesta.js';

export const estadisticas = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT (SELECT COUNT(DISTINCT beneficiario_id) FROM entregas) AS familias_ayudadas,
              (SELECT COUNT(*) FROM donaciones WHERE estado <> 'pendiente_recepcion') AS donaciones_recibidas`
    );
    ok(res, { personas_en_calle: 1284, ...rows[0] });
  } catch (error) {
    next(error);
  }
};

export const sedes = async (req, res, next) => {
  try {
    ok(res, await sedeModel.listar());
  } catch (error) {
    next(error);
  }
};

export const datosCuriosos = async (req, res, next) => {
  try {
    ok(res, await datoModel.listar());
  } catch (error) {
    next(error);
  }
};
