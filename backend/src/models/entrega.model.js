import { pool } from '../config/db.js';

const BASE = `SELECT e.id, e.cantidad, e.observacion, e.fecha_entrega, e.beneficiario_id, e.donacion_id, e.solicitud_id,
                     b.nombre AS familia, d.producto, d.unidad, (u.nombre || ' ' || u.apellido) AS voluntario
              FROM entregas e
              JOIN beneficiarios b ON b.id = e.beneficiario_id
              JOIN donaciones d ON d.id = e.donacion_id
              JOIN usuarios u ON u.id = e.voluntario_id`;

export const entregaModel = {
  insertar: async (datos, cliente = pool) =>
    (
      await cliente.query(
        `INSERT INTO entregas (beneficiario_id, donacion_id, voluntario_id, solicitud_id, cantidad, observacion)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [datos.beneficiario_id, datos.donacion_id, datos.voluntario_id, datos.solicitud_id || null, datos.cantidad, datos.observacion || null]
      )
    ).rows[0],

  ultimaEntregaDeBeneficiario: async (beneficiario_id, cliente = pool) =>
    (
      await cliente.query(
        `SELECT *, EXTRACT(EPOCH FROM (now() - fecha_entrega)) / 86400.0 AS dias_transcurridos
         FROM entregas WHERE beneficiario_id = $1 ORDER BY fecha_entrega DESC LIMIT 1`,
        [beneficiario_id]
      )
    ).rows[0],

  recientes: async () =>
    (await pool.query(`${BASE} WHERE e.fecha_entrega >= now() - interval '14 days' ORDER BY e.fecha_entrega DESC`)).rows,

  historial: async ({ page = 1, limit = 10 } = {}) => {
    const offset = (page - 1) * limit;
    const items = (await pool.query(`${BASE} ORDER BY e.fecha_entrega DESC, e.id DESC LIMIT $1 OFFSET $2`, [limit, offset])).rows;
    const total = (await pool.query('SELECT COUNT(*) AS total FROM entregas')).rows[0].total;
    return { items, page, limit, total };
  },

  mias: async (voluntario_id) =>
    (await pool.query(`${BASE} WHERE e.voluntario_id = $1 ORDER BY e.fecha_entrega DESC`, [voluntario_id])).rows,

  entregasPorMes: async () =>
    (
      await pool.query(
        `SELECT to_char(date_trunc('month', fecha_entrega), 'YYYY-MM') AS mes,
                COUNT(*) AS total_entregas, COALESCE(SUM(cantidad), 0) AS total_unidades
         FROM entregas GROUP BY 1 ORDER BY 1`
      )
    ).rows,
};
