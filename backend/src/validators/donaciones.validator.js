import { body } from 'express-validator';
import { hoy } from '../utils/respuesta.js';

export const validarDonacion = [
  body('nombre_donante').trim().notEmpty().withMessage('El nombre del donante es obligatorio'),
  body('producto').trim().notEmpty().withMessage('El producto es obligatorio'),
  body('tipo').trim().notEmpty().withMessage('El tipo es obligatorio'),
  body('cantidad').isInt({ gt: 0 }).withMessage('La cantidad debe ser un número entero mayor a 0').toInt(),
  body('fecha_vencimiento')
    .isISO8601({ strict: true }).withMessage('La fecha de vencimiento no es válida')
    .bail()
    .custom((valor) => valor.slice(0, 10) >= hoy()).withMessage('La fecha de vencimiento no puede ser anterior a hoy'),
  body('descripcion').optional({ values: 'falsy' }).isLength({ max: 300 }).withMessage('La descripción admite máximo 300 caracteres'),
];
