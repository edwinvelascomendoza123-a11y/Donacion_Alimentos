import { pool } from '../config/db.js';

export const sedeModel = {
  listar: async () => (await pool.query('SELECT * FROM sedes ORDER BY id')).rows,
};
