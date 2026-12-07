import { pool } from '../config/db.js';

export const beneficiarioModel = {
  crear: async (d) =>
    (
      await pool.query(
        `INSERT INTO beneficiarios (nombre, direccion, correo, miembros_familia, ingreso_mensual, condiciones, activo, solicitud_id)
         VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7) RETURNING *`,
        [d.nombre, d.direccion, d.correo || null, d.miembros_familia, d.ingreso_mensual ?? 0, d.condiciones || null, d.solicitud_id || null]
      )
    ).rows[0],
  listar: async ({ activo } = {}) => {
    const filtro = activo === undefined ? '' : 'WHERE activo = $1';
    return (await pool.query(`SELECT * FROM beneficiarios ${filtro} ORDER BY nombre`, activo === undefined ? [] : [activo])).rows;
  },
  obtenerPorId: async (id, cliente = pool) =>
    (await cliente.query('SELECT * FROM beneficiarios WHERE id = $1', [id])).rows[0],
  actualizar: async (id, d) =>
    (
      await pool.query(
        `UPDATE beneficiarios SET
           nombre = COALESCE($2, nombre), direccion = COALESCE($3, direccion), correo = COALESCE($4, correo),
           miembros_familia = COALESCE($5, miembros_familia), ingreso_mensual = COALESCE($6, ingreso_mensual),
           condiciones = COALESCE($7, condiciones), activo = COALESCE($8, activo)
         WHERE id = $1 RETURNING *`,
        [id, d.nombre ?? null, d.direccion ?? null, d.correo ?? null, d.miembros_familia ?? null, d.ingreso_mensual ?? null, d.condiciones ?? null, d.activo ?? null]
      )
    ).rows[0],
  baja: async (id) =>
    (await pool.query('UPDATE beneficiarios SET activo = FALSE WHERE id = $1 RETURNING *', [id])).rows[0],
};
