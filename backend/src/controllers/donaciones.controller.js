import { donacionModel } from '../models/donacion.model.js';
import { marcarVencidas } from '../services/entregas.service.js';
import { AppError } from '../utils/AppError.js';
import { ok, creado, hoy } from '../utils/respuesta.js';

export const listar = async (req, res, next) => {
  try {
    await marcarVencidas();
    ok(res, await donacionModel.listar({ estado: req.query.estado, tipo: req.query.tipo }));
  } catch (error) {
    next(error);
  }
};

export const listarMias = async (req, res, next) => {
  try {
    ok(res, await donacionModel.listarPorDonante(req.usuario.id));
  } catch (error) {
    next(error);
  }
};

export const obtener = async (req, res, next) => {
  try {
    const donacion = await donacionModel.obtenerPorId(req.params.id);
    if (!donacion) throw new AppError('La donación no existe', 404);
    if (req.usuario.rol === 'donador' && donacion.donante_id !== req.usuario.id) {
      throw new AppError('No tienes permiso para realizar esta acción', 403);
    }
    ok(res, donacion);
  } catch (error) {
    next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const { nombre_donante, producto, tipo, cantidad, unidad, fecha_vencimiento, descripcion } = req.body;
    const directa = req.usuario.rol !== 'donador';
    const donacion = await donacionModel.crear({
      donante_id: req.usuario.id,
      nombre_donante,
      producto,
      tipo,
      cantidad,
      unidad,
      fecha_vencimiento,
      descripcion,
      estado: directa ? 'disponible' : 'pendiente_recepcion',
      registrada_por: directa ? req.usuario.id : null,
    });
    creado(
      res,
      donacion,
      directa ? 'Donación registrada e incorporada al inventario' : 'Donación registrada. Llévala a una de nuestras sedes'
    );
  } catch (error) {
    next(error);
  }
};

export const actualizar = async (req, res, next) => {
  try {
    const actual = await donacionModel.obtenerPorId(req.params.id);
    if (!actual) throw new AppError('La donación no existe', 404);
    const datos = { ...req.body };
    delete datos.estado;
    const cantidad = datos.cantidad !== undefined && datos.cantidad !== '' ? Number(datos.cantidad) : actual.cantidad;
    const disponible =
      datos.cantidad_disponible !== undefined && datos.cantidad_disponible !== '' ? Number(datos.cantidad_disponible) : actual.cantidad_disponible;
    if (!Number.isInteger(cantidad) || cantidad <= 0) throw new AppError('La cantidad debe ser un entero mayor a 0', 400);
    if (!Number.isInteger(disponible) || disponible < 0) throw new AppError('La cantidad disponible debe ser un entero mayor o igual a 0', 400);
    if (disponible > cantidad) throw new AppError('La cantidad disponible no puede superar la cantidad total', 400);
    datos.cantidad = cantidad;
    datos.cantidad_disponible = disponible;
    const fecha = (datos.fecha_vencimiento || actual.fecha_vencimiento).slice(0, 10);
    datos.fecha_vencimiento = fecha;

    if (actual.estado === 'pendiente_recepcion') datos.estado = 'pendiente_recepcion';
    else if (fecha < hoy()) datos.estado = 'vencida';
    else datos.estado = disponible === 0 ? 'agotada' : 'disponible';

    ok(res, await donacionModel.actualizar(req.params.id, datos), 'Donación actualizada');
  } catch (error) {
    next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    const eliminada = await donacionModel.eliminar(req.params.id).catch((error) => {
      if (error.code === '23503') throw new AppError('No se puede eliminar: la donación ya tiene entregas registradas', 409);
      throw error;
    });
    if (!eliminada) throw new AppError('La donación no existe', 404);
    ok(res, eliminada, 'Donación eliminada');
  } catch (error) {
    next(error);
  }
};

export const recibir = async (req, res, next) => {
  try {
    const donacion = await donacionModel.marcarRecibida(req.params.id, req.usuario.id);
    if (!donacion) {
      const existente = await donacionModel.obtenerPorId(req.params.id);
      if (!existente) throw new AppError('La donación no existe', 404);
      throw new AppError(`La donación ya fue procesada (estado: ${existente.estado})`, 409);
    }
    ok(res, donacion, 'Recepción confirmada. La donación ya está en el inventario');
  } catch (error) {
    next(error);
  }
};
