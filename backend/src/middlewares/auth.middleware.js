import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

export const authenticate = (req, res, next) => {
  const cabecera = req.headers.authorization || '';
  const [tipo, token] = cabecera.split(' ');
  if (tipo !== 'Bearer' || !token) return next(new AppError('Debes iniciar sesión para continuar', 401));
  try {
    const { id, rol, nombre } = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id, rol, nombre };
    next();
  } catch {
    next(new AppError('La sesión no es válida o expiró', 401));
  }
};
