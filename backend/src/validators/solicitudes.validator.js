import { body } from 'express-validator';

export const validarSolicitud = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('direccion').trim().notEmpty().withMessage('La dirección (nombre de la calle) es obligatoria'),
  body('correo').trim().isEmail().withMessage('Ingresa un correo válido'),
  body('condiciones').trim().notEmpty().withMessage('Describe las condiciones en las que vives'),
  body('miembros_familia').isInt({ min: 1 }).withMessage('Los miembros de la familia deben ser un entero de 1 o más').toInt(),
  body('ingreso_mensual').isFloat({ min: 0 }).withMessage('El ingreso mensual debe ser un número mayor o igual a 0').toFloat(),
  body('alimentos_necesarios').trim().notEmpty().withMessage('Indica qué alimentos necesitas'),
];

export const validarRechazo = [
  body('motivo').trim().isLength({ min: 10 }).withMessage('El motivo debe tener al menos 10 caracteres'),
];
