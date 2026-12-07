import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { validarDonacion } from '../validators/donaciones.validator.js';
import { listar, listarMias, obtener, crear, actualizar, eliminar, recibir } from '../controllers/donaciones.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', authorize('voluntario', 'administrador'), listar);
router.get('/mias', authorize('donador'), listarMias);
router.get('/:id', obtener);
router.post('/', validarDonacion, validate, crear);
router.put('/:id', authorize('voluntario', 'administrador'), actualizar);
router.delete('/:id', authorize('administrador'), eliminar);
router.patch('/:id/recibir', authorize('voluntario'), recibir);
export default router;
