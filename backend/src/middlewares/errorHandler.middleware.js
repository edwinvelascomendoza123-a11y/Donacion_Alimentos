import { AppError } from '../utils/AppError.js';

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.code === '23505') {
    status = 409;
    message = 'Ya existe un registro con esos datos';
  } else if (err.code === '23503') {
    status = 400;
    message = 'El registro hace referencia a datos inexistentes o en uso';
  } else if (err.code === '23514') {
    status = 400;
    message = 'Los datos no cumplen las restricciones permitidas';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'El cuerpo de la petición no es un JSON válido';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera el tamaño máximo de 2 MB' : 'No se pudo procesar el archivo';
  }

  if (status >= 500 && !(err instanceof AppError)) {
    console.error(err);
    message = 'Ocurrió un error interno del servidor';
  }
  res.status(status).json({ ok: false, message, ...(err.errors ? { errors: err.errors } : {}) });
};
