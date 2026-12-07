
import 'dotenv/config';
import pg from 'pg';

// Fechas DATE como texto 'YYYY-MM-DD', NUMERIC y BIGINT como números
pg.types.setTypeParser(1082, (valor) => valor);
pg.types.setTypeParser(1700, (valor) => parseFloat(valor));
pg.types.setTypeParser(20, (valor) => parseInt(valor, 10));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.on('error', (error) => {
  console.error('Error inesperado en la conexión a Supabase:', error.message);
});

export const verificarConexion = async () => {
  try {
    await pool.query('SELECT 1');
    console.log('Conectado correctamente a Supabase PostgreSQL');
  } catch (error) {
    console.error(
      `No se pudo conectar a Supabase. Revisa backend/.env. Detalle: ${error.message}`
    );
    throw error;
  }
};

export const query = (texto, parametros) => pool.query(texto, parametros);
export default pool;
