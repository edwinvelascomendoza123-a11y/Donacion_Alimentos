import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { listar, alertas } from '../controllers/inventario.controller.js';

const router = Router();
router.use(authenticate, authorize('voluntario', 'administrador'));
router.get('/', listar);
router.get('/alertas', alertas);
export default router;
