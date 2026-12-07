import { Router } from 'express';
import { estadisticas, sedes, datosCuriosos } from '../controllers/publico.controller.js';

const router = Router();
router.get('/estadisticas', estadisticas);
router.get('/sedes', sedes);
router.get('/datos-curiosos', datosCuriosos);
export default router;
