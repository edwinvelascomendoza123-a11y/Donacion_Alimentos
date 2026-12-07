import 'dotenv/config';
import app from './app.js';
import { verificarConexion } from './config/db.js';
import { marcarVencidas } from './services/entregas.service.js';

const puerto = Number(process.env.PORT) || 4000;

app.listen(puerto, async () => {
  console.log(`API de Banco Alimentario en http://localhost:${puerto}/api`);
  await verificarConexion();
  marcarVencidas().catch(() => {});
  setInterval(() => marcarVencidas().catch(() => {}), 60 * 60 * 1000);
});
