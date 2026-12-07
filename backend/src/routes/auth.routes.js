import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { validarRegistro, validarLogin, validarOlvido, validarCambioRol } from '../validators/auth.validator.js';
import { register, login, forgotPassword, me, cambiarRol } from '../controllers/auth.controller.js';

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' },
});

const router = Router();
router.post('/register', validarRegistro, validate, register);
router.post('/login', limitador, validarLogin, validate, login);
router.post('/forgot-password', limitador, validarOlvido, validate, forgotPassword);
router.get('/me', authenticate, me);
router.patch('/rol', authenticate, validarCambioRol, validate, cambiarRol);
export default router;
