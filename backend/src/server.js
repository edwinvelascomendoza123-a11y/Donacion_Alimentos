import 'dotenv/config';
import app from './app.js';
import { verificarConexion } from './config/db.js';
import { marcarVencidas } from './services/entregas.service.js';

const puerto = Number(process.env.PORT) || 4000;

const iniciarServidor = async () => {
  try {
    await verificarConexion();

    app.listen(puerto, () => {
      console.log(`API de Banco Alimentario en http://localhost:${puerto}/api`);

      marcarVencidas().catch(() => {});
      setInterval(() => marcarVencidas().catch(() => {}), 60 * 60 * 1000);
    });
  } catch (error) {
    console.error('No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
};

iniciarServidor();
