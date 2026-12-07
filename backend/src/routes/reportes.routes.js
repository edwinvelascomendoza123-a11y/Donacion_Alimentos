import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { resumen, porVencer, entregasPorMes } from '../controllers/reportes.controller.js';

const router = Router();
router.use(authenticate, authorize('administrador'));
router.get('/resumen', resumen);
router.get('/por-vencer', porVencer);
router.get('/entregas-por-mes', entregasPorMes);
export default router;
