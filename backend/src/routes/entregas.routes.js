import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { validarEntrega } from '../validators/entregas.validator.js';
import { crear, recientes, historial, mias } from '../controllers/entregas.controller.js';

const router = Router();
router.use(authenticate);
router.post('/', authorize('voluntario'), validarEntrega, validate, crear);
router.get('/recientes', authorize('administrador'), recientes);
router.get('/historial', authorize('administrador'), historial);
router.get('/mias', authorize('voluntario'), mias);
export default router;
