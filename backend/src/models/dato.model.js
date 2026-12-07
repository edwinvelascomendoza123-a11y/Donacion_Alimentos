import { pool } from '../config/db.js';

export const datoModel = {
  listar: async () => (await pool.query('SELECT * FROM datos_curiosos ORDER BY id')).rows,
};
