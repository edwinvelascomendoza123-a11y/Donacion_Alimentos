import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { validarSolicitud, validarRechazo } from '../validators/solicitudes.validator.js';
import { crear, listar, aprobar, rechazar, asignadas } from '../controllers/solicitudes.controller.js';

const router = Router();
router.use(authenticate);
router.post('/', validarSolicitud, validate, crear);
router.get('/asignadas', authorize('voluntario'), asignadas);
router.get('/', authorize('administrador'), listar);
router.patch('/:id/aprobar', authorize('administrador'), aprobar);
router.patch('/:id/rechazar', authorize('administrador'), validarRechazo, validate, rechazar);
export default router;
