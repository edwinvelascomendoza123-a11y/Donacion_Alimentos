import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { AppError } from '../utils/AppError.js';
import { estadisticas, actualizarFoto, listar } from '../controllers/usuarios.controller.js';

const carpeta = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
fs.mkdirSync(carpeta, { recursive: true });

const subida = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, carpeta),
    filename: (req, file, cb) => cb(null, `usuario-${req.usuario.id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith('image/') ? cb(null, true) : cb(new AppError('El archivo debe ser una imagen', 400)),
});

const router = Router();
router.get('/me/estadisticas', authenticate, estadisticas);
router.patch('/me/foto', authenticate, subida.single('foto'), actualizarFoto);
router.get('/', authenticate, authorize('administrador'), listar);
export default router;
