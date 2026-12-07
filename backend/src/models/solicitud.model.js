import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const BASE = `SELECT s.*, (v.nombre || ' ' || v.apellido) AS voluntario_nombre, b.id AS beneficiario_id
              FROM solicitudes s
              LEFT JOIN usuarios v ON v.id = s.voluntario_id
              LEFT JOIN beneficiarios b ON b.solicitud_id = s.id`;

export const solicitudModel = {
  crear: async (d) =>
    (
      await pool.query(
        `INSERT INTO solicitudes (usuario_id, nombre, direccion, correo, condiciones, miembros_familia, ingreso_mensual, alimentos_necesarios)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [d.usuario_id, d.nombre, d.direccion, d.correo, d.condiciones, d.miembros_familia, d.ingreso_mensual, d.alimentos_necesarios]
      )
    ).rows[0],
  listar: async (estado) => {
    const filtro = estado ? 'WHERE s.estado = $1' : '';
    return (await pool.query(`${BASE} ${filtro} ORDER BY s.creado_en DESC`, estado ? [estado] : [])).rows;
  },
  obtenerPorId: async (id) => (await pool.query(`${BASE} WHERE s.id = $1`, [id])).rows[0],
  pendienteDeUsuario: async (usuario_id) =>
    (await pool.query("SELECT id FROM solicitudes WHERE usuario_id = $1 AND estado = 'pendiente' LIMIT 1", [usuario_id])).rows[0],
  cambiarEstado: async (id, estado) =>
    (await pool.query('UPDATE solicitudes SET estado = $2 WHERE id = $1 RETURNING *', [id, estado])).rows[0],
  asignarVoluntario: async (id, voluntario_id) =>
    (await pool.query('UPDATE solicitudes SET voluntario_id = $2 WHERE id = $1 RETURNING *', [id, voluntario_id])).rows[0],
  listarAsignadas: async (voluntario_id) =>
    (
      await pool.query(`${BASE} WHERE s.voluntario_id = $1 AND s.estado = 'aprobada' ORDER BY s.creado_en ASC`, [voluntario_id])
    ).rows,

  // Aprueba la solicitud, crea o activa al beneficiario y asigna voluntario (todo en una transacción)
  aprobar: async (id, voluntario_id, revisor_id) => {
    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      const { rows } = await cliente.query('SELECT * FROM solicitudes WHERE id = $1 FOR UPDATE', [id]);
      const solicitud = rows[0];
      if (!solicitud) throw new AppError('La solicitud no existe', 404);
      if (solicitud.estado !== 'pendiente') throw new AppError(`La solicitud ya fue resuelta (estado: ${solicitud.estado})`, 409);

      let voluntarioFinal = voluntario_id;
      if (voluntarioFinal) {
        const v = await cliente.query("SELECT id FROM usuarios WHERE id = $1 AND rol = 'voluntario'", [voluntarioFinal]);
        if (v.rowCount === 0) throw new AppError('El voluntario indicado no existe o no tiene rol de voluntario', 409);
      } else {
        const auto = await cliente.query(
          `SELECT u.id FROM usuarios u
           LEFT JOIN solicitudes s ON s.voluntario_id = u.id AND s.estado = 'aprobada'
           WHERE u.rol = 'voluntario' GROUP BY u.id ORDER BY COUNT(s.id) ASC, u.id ASC LIMIT 1`
        );
        if (auto.rowCount === 0) throw new AppError('No hay voluntarios disponibles para asignar la solicitud', 409);
        voluntarioFinal = auto.rows[0].id;
      }

      const actualizada = (
        await cliente.query(
          `UPDATE solicitudes SET estado = 'aprobada', voluntario_id = $2, revisada_por = $3, revisada_en = now()
           WHERE id = $1 RETURNING *`,
          [id, voluntarioFinal, revisor_id]
        )
      ).rows[0];

      const existente = await cliente.query('SELECT id FROM beneficiarios WHERE lower(correo) = lower($1) LIMIT 1', [solicitud.correo]);
      let beneficiario;
      if (existente.rowCount > 0) {
        beneficiario = (
          await cliente.query(
            `UPDATE beneficiarios SET activo = TRUE, solicitud_id = $2, nombre = $3, direccion = $4,
               miembros_familia = $5, ingreso_mensual = $6, condiciones = $7
             WHERE id = $1 RETURNING *`,
            [existente.rows[0].id, id, solicitud.nombre, solicitud.direccion, solicitud.miembros_familia, solicitud.ingreso_mensual, solicitud.condiciones]
          )
        ).rows[0];
      } else {
        beneficiario = (
          await cliente.query(
            `INSERT INTO beneficiarios (nombre, direccion, correo, miembros_familia, ingreso_mensual, condiciones, activo, solicitud_id)
             VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7) RETURNING *`,
            [solicitud.nombre, solicitud.direccion, solicitud.correo, solicitud.miembros_familia, solicitud.ingreso_mensual, solicitud.condiciones, id]
          )
        ).rows[0];
      }
      await cliente.query('COMMIT');
      return { solicitud: actualizada, beneficiario };
    } catch (error) {
      await cliente.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      cliente.release();
    }
  },

  rechazar: async (id, motivo, revisor_id) =>
    (
      await pool.query(
        `UPDATE solicitudes SET estado = 'rechazada', motivo_rechazo = $2, revisada_por = $3, revisada_en = now()
         WHERE id = $1 AND estado = 'pendiente' RETURNING *`,
        [id, motivo, revisor_id]
      )
    ).rows[0],
};
