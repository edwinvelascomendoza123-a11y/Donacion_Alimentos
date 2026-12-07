import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { entregaModel } from '../models/entrega.model.js';
import { donacionModel } from '../models/donacion.model.js';

const formatear = (fecha) => new Date(fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });

export const registrarEntrega = async ({ beneficiario_id, donacion_id, cantidad, voluntario_id, solicitud_id, observacion }) => {
  const diasEntreEntregas = Number(process.env.DIAS_ENTRE_ENTREGAS) || 15;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Bloqueo de la fila de la donación antes de validar stock
    const { rows: filas } = await client.query(
      'SELECT d.*, (d.fecha_vencimiento < CURRENT_DATE) AS esta_vencida FROM donaciones d WHERE d.id = $1 FOR UPDATE',
      [donacion_id]
    );
    const donacion = filas[0];
    if (!donacion) throw new AppError('La donación indicada no existe', 404);

    // R1: no entregar donaciones vencidas
    if (donacion.esta_vencida || donacion.estado === 'vencida') {
      throw new AppError('No se pueden entregar productos vencidos', 409);
    }
    if (donacion.estado !== 'disponible') {
      throw new AppError(`La donación no está disponible para entrega (estado: ${donacion.estado})`, 409);
    }

    // R2: no superar la cantidad disponible
    if (cantidad > donacion.cantidad_disponible) {
      throw new AppError(
        `La cantidad solicitada (${cantidad}) supera la disponible: quedan ${donacion.cantidad_disponible} ${donacion.unidad}`,
        409
      );
    }

    // R3: beneficiario activo y sin entregas dentro de DIAS_ENTRE_ENTREGAS
    const { rows: filasBeneficiario } = await client.query('SELECT * FROM beneficiarios WHERE id = $1 FOR UPDATE', [beneficiario_id]);
    const beneficiario = filasBeneficiario[0];
    if (!beneficiario) throw new AppError('El beneficiario indicado no existe', 404);
    if (!beneficiario.activo) throw new AppError('El beneficiario está dado de baja y no puede recibir entregas', 409);

    const ultima = await entregaModel.ultimaEntregaDeBeneficiario(beneficiario_id, client);
    if (ultima && ultima.dias_transcurridos < diasEntreEntregas) {
      const proxima = new Date(new Date(ultima.fecha_entrega).getTime() + diasEntreEntregas * 86400000);
      throw new AppError(
        `${beneficiario.nombre} ya recibió una entrega el ${formatear(ultima.fecha_entrega)}. Podrá recibir otra a partir del ${formatear(proxima)} (cada ${diasEntreEntregas} días)`,
        409
      );
    }

    const entrega = await entregaModel.insertar({ beneficiario_id, donacion_id, voluntario_id, solicitud_id, cantidad, observacion }, client);
    const nuevoStock = donacion.cantidad_disponible - cantidad;
    await donacionModel.actualizarStockEstado(donacion_id, nuevoStock, nuevoStock === 0 ? 'agotada' : 'disponible', client);
    if (solicitud_id) {
      await client.query("UPDATE solicitudes SET estado = 'atendida' WHERE id = $1 AND estado = 'aprobada'", [solicitud_id]);
    }

    await client.query('COMMIT');
    return entrega;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};

// Marca como 'vencida' las donaciones disponibles con fecha anterior a hoy
export const marcarVencidas = async () => {
  const { rowCount } = await pool.query(
    "UPDATE donaciones SET estado = 'vencida' WHERE estado = 'disponible' AND fecha_vencimiento < CURRENT_DATE"
  );
  return rowCount;
};
