import { pool } from '../config/db.js';

const diasAlerta = () => Number(process.env.DIAS_ALERTA_VENCIMIENTO) || 7;

export const conAlerta = (donacion) => {
  const dias = donacion.dias_para_vencer;
  const alerta = dias < 0 ? 'vencido' : dias <= diasAlerta() ? 'por_vencer' : 'ok';
  return { ...donacion, alerta };
};

const BASE = `SELECT d.*, (d.fecha_vencimiento - CURRENT_DATE) AS dias_para_vencer FROM donaciones d`;

export const donacionModel = {
  crear: async (datos, cliente = pool) =>
    (
      await cliente.query(
        `INSERT INTO donaciones (donante_id, nombre_donante, producto, tipo, cantidad, cantidad_disponible, unidad,
           fecha_vencimiento, descripcion, estado, registrada_por)
         VALUES ($1,$2,$3,$4,$5,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [
          datos.donante_id,
          datos.nombre_donante,
          datos.producto,
          datos.tipo,
          datos.cantidad,
          datos.unidad || 'unidades',
          datos.fecha_vencimiento,
          datos.descripcion || null,
          datos.estado || 'pendiente_recepcion',
          datos.registrada_por || null,
        ]
      )
    ).rows[0],

  listar: async ({ estado, tipo } = {}) => {
    const condiciones = [];
    const parametros = [];
    if (estado) {
      parametros.push(estado);
      condiciones.push(`d.estado = $${parametros.length}`);
    }
    if (tipo) {
      parametros.push(tipo);
      condiciones.push(`d.tipo = $${parametros.length}`);
    }
    const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const { rows } = await pool.query(`${BASE} ${donde} ORDER BY d.creado_en DESC, d.id DESC`, parametros);
    return rows.map(conAlerta);
  },

  obtenerPorId: async (id, cliente = pool) => {
    const { rows } = await cliente.query(`${BASE} WHERE d.id = $1`, [id]);
    return rows[0] ? conAlerta(rows[0]) : undefined;
  },

  listarPorDonante: async (donante_id) => {
    const { rows } = await pool.query(`${BASE} WHERE d.donante_id = $1 ORDER BY d.creado_en DESC`, [donante_id]);
    return rows.map(conAlerta);
  },

  actualizar: async (id, d) =>
    (
      await pool.query(
        `UPDATE donaciones SET
           nombre_donante = COALESCE($2, nombre_donante),
           producto = COALESCE($3, producto),
           tipo = COALESCE($4, tipo),
           cantidad = COALESCE($5, cantidad),
           cantidad_disponible = COALESCE($6, cantidad_disponible),
           unidad = COALESCE($7, unidad),
           fecha_vencimiento = COALESCE($8, fecha_vencimiento),
           descripcion = COALESCE($9, descripcion),
           estado = COALESCE($10, estado)
         WHERE id = $1 RETURNING *`,
        [
          id,
          d.nombre_donante ?? null,
          d.producto ?? null,
          d.tipo ?? null,
          d.cantidad ?? null,
          d.cantidad_disponible ?? null,
          d.unidad ?? null,
          d.fecha_vencimiento ?? null,
          d.descripcion ?? null,
          d.estado ?? null,
        ]
      )
    ).rows[0],

  actualizarStockEstado: async (id, cantidad_disponible, estado, cliente = pool) =>
    (
      await cliente.query(
        'UPDATE donaciones SET cantidad_disponible = $2, estado = $3 WHERE id = $1 RETURNING *',
        [id, cantidad_disponible, estado]
      )
    ).rows[0],

  eliminar: async (id) => (await pool.query('DELETE FROM donaciones WHERE id = $1 RETURNING id', [id])).rows[0],

  marcarRecibida: async (id, voluntario_id) =>
    (
      await pool.query(
        `UPDATE donaciones
         SET estado = CASE WHEN fecha_vencimiento < CURRENT_DATE THEN 'vencida' ELSE 'disponible' END,
             registrada_por = $2
         WHERE id = $1 AND estado = 'pendiente_recepcion' RETURNING *`,
        [id, voluntario_id]
      )
    ).rows[0],

  inventario: async () => {
    const { rows } = await pool.query(
      `${BASE} WHERE d.estado IN ('disponible','vencida') AND d.cantidad_disponible > 0
       ORDER BY d.fecha_vencimiento ASC, d.id ASC`
    );
    return rows.map(conAlerta);
  },
};
