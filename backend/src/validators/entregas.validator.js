import { body } from 'express-validator';

export const validarEntrega = [
  body('beneficiario_id').isInt({ gt: 0 }).withMessage('Selecciona una familia beneficiaria').toInt(),
  body('donacion_id').isInt({ gt: 0 }).withMessage('Selecciona una donación').toInt(),
  body('cantidad').isInt({ gt: 0 }).withMessage('La cantidad debe ser un número entero mayor a 0').toInt(),
  body('solicitud_id').optional({ values: 'null' }).isInt({ gt: 0 }).withMessage('La solicitud no es válida').toInt(),
  body('observacion').optional({ values: 'falsy' }).isLength({ max: 300 }).withMessage('La observación admite máximo 300 caracteres'),
];
