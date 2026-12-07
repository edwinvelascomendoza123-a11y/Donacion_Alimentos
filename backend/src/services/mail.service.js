import nodemailer from 'nodemailer';

const hayCorreo = () => Boolean(process.env.MAIL_HOST);

const crearTransporte = () =>
  nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT) || 587,
    secure: Number(process.env.MAIL_PORT) === 465,
    auth: process.env.MAIL_USER ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } : undefined,
  });

const enviar = async ({ para, asunto, texto }) => {
  if (!hayCorreo()) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[CORREO SIMULADO] Para: ${para}\nAsunto: ${asunto}\n${texto}\n`);
    }
    return false;
  }
  try {
    await crearTransporte().sendMail({ from: process.env.MAIL_FROM || process.env.MAIL_USER, to: para, subject: asunto, text: texto });
    return true;
  } catch (error) {
    console.error('No se pudo enviar el correo:', error.code || error.message);
    return false;
  }
};

export const enviarCorreoRechazo = (correo, nombre, motivo) =>
  enviar({
    para: correo,
    asunto: 'Resultado de tu solicitud en Banco Alimentario',
    texto: `Hola ${nombre},\n\nRevisamos tu solicitud de ayuda alimentaria y, por ahora, no pudimos aprobarla.\n\nMotivo: ${motivo}\n\nSi tu situación cambia, puedes volver a postular desde ${process.env.FRONTEND_URL || ''}.\n\nBanco Alimentario`,
  });

export const enviarPasswordTemporal = (correo, nombre, passwordTemporal) =>
  enviar({
    para: correo,
    asunto: 'Tu contraseña temporal de Banco Alimentario',
    texto: `Hola ${nombre},\n\nTu contraseña temporal es: ${passwordTemporal}\n\nInicia sesión con ella y cámbiala lo antes posible.\n\nBanco Alimentario`,
  });
