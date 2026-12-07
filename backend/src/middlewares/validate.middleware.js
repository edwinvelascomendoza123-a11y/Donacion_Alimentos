import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) return next();
  const errors = resultado.array({ onlyFirstError: true }).map((e) => ({ campo: e.path, mensaje: e.msg }));
  return res.status(400).json({ ok: false, message: 'Hay datos inválidos en el formulario', errors });
};
