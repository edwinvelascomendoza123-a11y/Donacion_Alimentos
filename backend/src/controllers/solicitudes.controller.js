import { solicitudModel } from '../models/solicitud.model.js';
import { enviarCorreoRechazo } from '../services/mail.service.js';
import { AppError } from '../utils/AppError.js';
import { ok, creado } from '../utils/respuesta.js';

export const crear = async (req, res, next) => {
  try {
    if (await solicitudModel.pendienteDeUsuario(req.usuario.id)) {
      throw new AppError('Ya tienes una solicitud pendiente de revisión', 409);
    }
    const { nombre, direccion, correo, condiciones, miembros_familia, ingreso_mensual, alimentos_necesarios } = req.body;
    const solicitud = await solicitudModel.crear({
      usuario_id: req.usuario.id, nombre, direccion, correo, condiciones, miembros_familia, ingreso_mensual, alimentos_necesarios,
    });
    creado(res, solicitud, 'Solicitud enviada. Un administrador la revisará pronto');
  } catch (error) {
    next(error);
  }
};

export const listar = async (req, res, next) => {
  try {
    ok(res, await solicitudModel.listar(req.query.estado));
  } catch (error) {
    next(error);
  }
};

export const aprobar = async (req, res, next) => {
  try {
    const voluntarioId = req.body?.voluntario_id ? Number(req.body.voluntario_id) : null;
    const resultado = await solicitudModel.aprobar(req.params.id, voluntarioId, req.usuario.id);
    ok(res, resultado, 'Solicitud aprobada y voluntario asignado');
  } catch (error) {
    next(error);
  }
};

export const rechazar = async (req, res, next) => {
  try {
    const existente = await solicitudModel.obtenerPorId(req.params.id);
    if (!existente) throw new AppError('La solicitud no existe', 404);
    if (existente.estado !== 'pendiente') throw new AppError(`La solicitud ya fue resuelta (estado: ${existente.estado})`, 409);
    const solicitud = await solicitudModel.rechazar(req.params.id, req.body.motivo, req.usuario.id);
    if (!solicitud) throw new AppError('La solicitud ya no está pendiente', 409);
    await enviarCorreoRechazo(solicitud.correo, solicitud.nombre, solicitud.motivo_rechazo);
    ok(res, solicitud, 'Solicitud rechazada. Se notificó al postulante por correo');
  } catch (error) {
    next(error);
  }
};

export const asignadas = async (req, res, next) => {
  try {
    ok(res, await solicitudModel.listarAsignadas(req.usuario.id));
  } catch (error) {
    next(error);
  }
};
