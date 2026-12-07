import { pool } from '../config/db.js';
import { donacionModel } from '../models/donacion.model.js';
import { entregaModel } from '../models/entrega.model.js';
import { marcarVencidas } from '../services/entregas.service.js';
import { ok } from '../utils/respuesta.js';

export const resumen = async (req, res, next) => {
  try {
    await marcarVencidas();
    const { rows } = await pool.query(
      `SELECT (SELECT COUNT(*) FROM donaciones) AS donaciones_total,
              (SELECT COALESCE(SUM(cantidad_disponible), 0) FROM donaciones WHERE estado = 'disponible') AS unidades_disponibles,
              (SELECT COUNT(*) FROM donaciones WHERE estado = 'pendiente_recepcion') AS pendientes_recepcion,
              (SELECT COUNT(*) FROM donaciones WHERE estado = 'vencida') AS donaciones_vencidas,
              (SELECT COUNT(*) FROM entregas) AS entregas_total,
              (SELECT COUNT(DISTINCT beneficiario_id) FROM entregas) AS familias_atendidas,
              (SELECT COUNT(*) FROM solicitudes WHERE estado = 'pendiente') AS solicitudes_pendientes,
              (SELECT COUNT(*) FROM beneficiarios WHERE activo) AS beneficiarios_activos`
    );
    const inventario = await donacionModel.inventario();
    ok(res, { ...rows[0], productos_por_vencer: inventario.filter((i) => i.alerta === 'por_vencer').length });
  } catch (error) {
    next(error);
  }
};

export const porVencer = async (req, res, next) => {
  try {
    await marcarVencidas();
    const inventario = await donacionModel.inventario();
    ok(res, inventario.filter((i) => i.alerta === 'por_vencer'));
  } catch (error) {
    next(error);
  }
};

export const entregasPorMes = async (req, res, next) => {
  try {
    ok(res, await entregaModel.entregasPorMes());
  } catch (error) {
    next(error);
  }
};
