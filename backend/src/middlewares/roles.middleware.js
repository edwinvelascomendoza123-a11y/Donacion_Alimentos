import { AppError } from '../utils/AppError.js';

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return next(new AppError('No tienes permiso para realizar esta acción', 403));
    }
    next();
  };
