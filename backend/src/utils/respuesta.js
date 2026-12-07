export const ok = (res, data, message, status = 200) =>
  res.status(status).json({ ok: true, data, ...(message ? { message } : {}) });

export const creado = (res, data, message) => ok(res, data, message, 201);

// Fecha local de hoy en formato YYYY-MM-DD
export const hoy = () => {
  const ahora = new Date();
  return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
