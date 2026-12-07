import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/roles.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { validarBeneficiario } from '../validators/beneficiarios.validator.js';
import { listar, obtener, crear, actualizar, eliminar } from '../controllers/beneficiarios.controller.js';

const router = Router();
router.use(authenticate, authorize('voluntario', 'administrador'));
router.get('/', listar);
router.get('/:id', obtener);
router.post('/', validarBeneficiario, validate, crear);
router.put('/:id', validarBeneficiario, validate, actualizar);
router.delete('/:id', authorize('administrador'), eliminar);
export default router;
