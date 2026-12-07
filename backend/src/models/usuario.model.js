import { pool } from '../config/db.js';

export const usuarioModel = {
  buscarPorId: async (id) => (await pool.query('SELECT * FROM usuarios WHERE id = $1', [id])).rows[0],
  buscarPorCorreo: async (correo) =>
    (await pool.query('SELECT * FROM usuarios WHERE lower(correo) = lower($1)', [correo])).rows[0],
  buscarPorUsuario: async (usuario) =>
    (await pool.query('SELECT * FROM usuarios WHERE lower(usuario) = lower($1)', [usuario])).rows[0],
  crear: async ({ nombre, apellido, usuario, correo, password_hash, rol = 'donador' }) =>
    (
      await pool.query(
        `INSERT INTO usuarios (nombre, apellido, usuario, correo, password_hash, rol)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [nombre, apellido, usuario, correo, password_hash, rol]
      )
    ).rows[0],
  actualizarRol: async (id, rol) =>
    (await pool.query('UPDATE usuarios SET rol = $2 WHERE id = $1 RETURNING *', [id, rol])).rows[0],
  actualizarFoto: async (id, foto_url) =>
    (await pool.query('UPDATE usuarios SET foto_url = $2 WHERE id = $1 RETURNING *', [id, foto_url])).rows[0],
  actualizarPassword: async (id, password_hash) =>
    pool.query('UPDATE usuarios SET password_hash = $2 WHERE id = $1', [id, password_hash]),
  estadisticas: async (id) =>
    (
      await pool.query(
        `SELECT COUNT(*) AS total_donaciones, COALESCE(SUM(cantidad), 0) AS total_unidades,
                MAX(creado_en) AS ultima_donacion
         FROM donaciones
         WHERE donante_id = $1 AND EXTRACT(YEAR FROM creado_en) = EXTRACT(YEAR FROM CURRENT_DATE)`,
        [id]
      )
    ).rows[0],
  listarPorRol: async (rol) =>
    (
      await pool.query(
        `SELECT u.id, u.nombre, u.apellido, u.correo, u.rol,
                (SELECT COUNT(*) FROM solicitudes s WHERE s.voluntario_id = u.id AND s.estado = 'aprobada') AS solicitudes_asignadas
         FROM usuarios u WHERE u.rol = $1 ORDER BY u.nombre`,
        [rol]
      )
    ).rows,
};
