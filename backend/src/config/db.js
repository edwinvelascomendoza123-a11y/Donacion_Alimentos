import 'dotenv/config';
import pg from 'pg';

// Fechas DATE como texto 'YYYY-MM-DD', NUMERIC y BIGINT como números
pg.types.setTypeParser(1082, (valor) => valor);
pg.types.setTypeParser(1700, (valor) => parseFloat(valor));
pg.types.setTypeParser(20, (valor) => parseInt(valor, 10));

export const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'ComparteDonacion',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

pool.on('error', (error) => {
  console.error('Error inesperado en la conexión a PostgreSQL:', error.message);
});

export const verificarConexion = async () => {
  try {
    await pool.query('SELECT 1');
    console.log(`Conectado a PostgreSQL (${process.env.DB_NAME || 'ComparteDonacion'})`);
  } catch (error) {
    console.error(
      `No se pudo conectar a PostgreSQL. Revisa backend/.env y que la base "${process.env.DB_NAME || 'ComparteDonacion'}" exista. Detalle: ${error.message}`
    );
  }
};

export const query = (texto, parametros) => pool.query(texto, parametros);
export default pool;
