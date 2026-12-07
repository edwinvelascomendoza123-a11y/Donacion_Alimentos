import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { usuarioModel } from '../models/usuario.model.js';
import { AppError } from '../utils/AppError.js';
import { enviarPasswordTemporal } from './mail.service.js';

export const datosPublicos = (usuario) => {
  const { password_hash, ...resto } = usuario;
  return resto;
};

export const generarToken = (usuario) =>
  jwt.sign({ id: usuario.id, rol: usuario.rol, nombre: usuario.nombre }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '8h',
  });

const generarNombreUsuario = async (correo) => {
  const base = correo.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'usuario';
  let candidato = base;
  let contador = 1;
  while (await usuarioModel.buscarPorUsuario(candidato)) {
    contador += 1;
    candidato = `${base}${contador}`;
  }
  return candidato;
};

export const registrar = async ({ nombre, apellido, correo, password }) => {
  if (await usuarioModel.buscarPorCorreo(correo)) throw new AppError('Ya existe una cuenta con ese correo', 409);
  const usuario = await usuarioModel.crear({
    nombre,
    apellido,
    correo,
    usuario: await generarNombreUsuario(correo),
    password_hash: await bcrypt.hash(password, 10),
    rol: 'donador',
  });
  return { token: generarToken(usuario), usuario: datosPublicos(usuario) };
};

export const iniciarSesion = async ({ usuario: identificador, password }) => {
  const encontrado =
    (await usuarioModel.buscarPorUsuario(identificador)) || (await usuarioModel.buscarPorCorreo(identificador));
  const valido = encontrado && (await bcrypt.compare(password, encontrado.password_hash));
  if (!valido) throw new AppError('Usuario o contraseña incorrectos', 401);
  return { token: generarToken(encontrado), usuario: datosPublicos(encontrado) };
};

export const recuperarPassword = async (correo) => {
  const usuario = await usuarioModel.buscarPorCorreo(correo);
  if (!usuario) return;
  const temporal = `${crypto.randomBytes(8).toString('base64url')}a1`;
  await usuarioModel.actualizarPassword(usuario.id, await bcrypt.hash(temporal, 10));
  if (!process.env.MAIL_HOST && process.env.NODE_ENV !== 'production') {
    console.log(`[DESARROLLO] Contraseña temporal para ${correo}: ${temporal}`);
  }
  await enviarPasswordTemporal(usuario.correo, usuario.nombre, temporal);
};
