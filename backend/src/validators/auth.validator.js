import { body } from 'express-validator';

export const validarRegistro = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('apellido').trim().notEmpty().withMessage('El apellido es obligatorio'),
  body('correo').trim().isEmail().withMessage('Ingresa un correo válido').normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/[A-Za-z]/).withMessage('La contraseña debe incluir al menos una letra')
    .matches(/\d/).withMessage('La contraseña debe incluir al menos un número'),
];

export const validarLogin = [
  body('usuario').trim().notEmpty().withMessage('Ingresa tu usuario o correo'),
  body('password').notEmpty().withMessage('Ingresa tu contraseña'),
];

export const validarOlvido = [body('correo').trim().isEmail().withMessage('Ingresa un correo válido')];

export const validarCambioRol = [
  body('rol').isIn(['voluntario', 'donador']).withMessage("El rol debe ser 'voluntario' o 'donador'"),
];
