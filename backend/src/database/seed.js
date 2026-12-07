import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

const carpeta = path.dirname(fileURLToPath(import.meta.url));
const esquema = fs.readFileSync(path.join(carpeta, 'schema.sql'), 'utf8');

const sembrar = async () => {
  const cliente = await pool.connect();
  try {
    await cliente.query(esquema);
    if (process.argv.includes('--solo-esquema')) {
      console.log('Esquema creado correctamente.');
      return;
    }

    const existente = await cliente.query("SELECT id FROM usuarios WHERE usuario = 'admin'");
    if (existente.rowCount > 0) {
      console.log('Las semillas ya estaban cargadas; no se duplicó nada.');
      return;
    }

    const q = async (sql, params) => (await cliente.query(sql, params)).rows[0]?.id;
    await cliente.query('BEGIN');

    const hashAdmin = await bcrypt.hash('Admin123*', 10);
    const hashVoluntario = await bcrypt.hash('Volun123*', 10);
    const hashDonador = await bcrypt.hash('Donador123*', 10);
    const usuario = (nombre, apellido, nick, correo, hash, rol) =>
      q(
        `INSERT INTO usuarios (nombre, apellido, usuario, correo, password_hash, rol)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [nombre, apellido, nick, correo, hash, rol]
      );

    const admin = await usuario('Administrador', 'General', 'admin', 'admin@bancoalimentario.org', hashAdmin, 'administrador');
    const vol1 = await usuario('Marta', 'Salazar', 'voluntario1', 'voluntario1@correo.com', hashVoluntario, 'voluntario');
    await usuario('Diego', 'Paredes', 'voluntario2', 'voluntario2@correo.com', hashVoluntario, 'voluntario');
    const don1 = await usuario('Lucía', 'Fernández', 'donador1', 'donador1@correo.com', hashDonador, 'donador');
    const don2 = await usuario('Carlos', 'Mamani', 'donador2', 'donador2@correo.com', hashDonador, 'donador');
    const don3 = await usuario('Rosa', 'Quispe', 'donador3', 'donador3@correo.com', hashDonador, 'donador');

    const donacion = (donante, nombre, producto, tipo, cantidad, disponible, unidad, dias, descripcion, estado, registrada) =>
      q(
        `INSERT INTO donaciones (donante_id, nombre_donante, producto, tipo, cantidad, cantidad_disponible, unidad,
           fecha_vencimiento, descripcion, estado, registrada_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7, CURRENT_DATE + $8::int, $9,$10,$11) RETURNING id`,
        [donante, nombre, producto, tipo, cantidad, disponible, unidad, dias, descripcion, estado, registrada]
      );

    const arroz = await donacion(don1, 'Lucía Fernández', 'Arroz', 'Granos y cereales', 100, 80, 'kg', 120, 'Arroz de grano largo', 'disponible', vol1);
    const aceite = await donacion(don2, 'Carlos Mamani', 'Aceite', 'Aceites y condimentos', 60, 50, 'litros', 6, 'Aceite vegetal', 'disponible', vol1);
    const leche = await donacion(don3, 'Rosa Quispe', 'Leche', 'Lácteos', 80, 50, 'litros', 3, 'Leche entera en caja', 'disponible', vol1);
    await donacion(don1, 'Lucía Fernández', 'Fideos', 'Granos y cereales', 70, 70, 'paquetes', 200, 'Fideos tallarín', 'pendiente_recepcion', null);
    await donacion(don2, 'Carlos Mamani', 'Lentejas', 'Granos y cereales', 50, 50, 'kg', 150, 'Lentejas secas', 'disponible', vol1);
    const atun = await donacion(don3, 'Rosa Quispe', 'Atún', 'Enlatados', 120, 90, 'latas', 5, 'Atún en agua', 'disponible', vol1);
    await donacion(don1, 'Panadería Central', 'Pan', 'Panadería', 40, 40, 'unidades', -3, 'Pan del día anterior', 'vencida', vol1);
    await donacion(don2, 'Mercado Norte', 'Frutas', 'Frutas y verduras', 30, 30, 'kg', -2, 'Frutas de temporada', 'vencida', vol1);
    const enlatados = await donacion(don3, 'Rosa Quispe', 'Enlatados variados', 'Enlatados', 90, 70, 'latas', 180, 'Verduras y legumbres en lata', 'disponible', vol1);
    await donacion(don1, 'Lucía Fernández', 'Harina', 'Granos y cereales', 60, 60, 'kg', 240, 'Harina de trigo', 'pendiente_recepcion', null);

    const solicitud = (usuarioId, nombre, direccion, correo, condiciones, miembros, ingreso, alimentos, estado, motivo, voluntario, revisor) =>
      q(
        `INSERT INTO solicitudes (usuario_id, nombre, direccion, correo, condiciones, miembros_familia, ingreso_mensual,
           alimentos_necesarios, estado, motivo_rechazo, voluntario_id, revisada_por, revisada_en)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, CASE WHEN $12::int IS NULL THEN NULL ELSE now() END) RETURNING id`,
        [usuarioId, nombre, direccion, correo, condiciones, miembros, ingreso, alimentos, estado, motivo, voluntario, revisor]
      );

    await solicitud(don2, 'Ana Choque', 'Calle Los Pinos', 'ana.choque@correo.com', 'Vivienda alquilada de una habitación, sin empleo estable', 5, 600, 'Arroz, aceite y leche para los niños', 'pendiente', null, null, null);
    await solicitud(don3, 'Julio Vargas', 'Calle Illampu', 'julio.vargas@correo.com', 'Adulto mayor que vive solo con pensión mínima', 1, 450, 'Granos, enlatados y pan', 'pendiente', null, null, null);
    const solAprobada = await solicitud(don1, 'Familia Mendoza Vargas', 'Calle Sucre', 'mendoza@correo.com', 'Familia numerosa con un solo ingreso', 6, 900, 'Arroz, leche y atún', 'aprobada', null, vol1, admin);
    await solicitud(don2, 'Pedro Limachi', 'Calle Murillo', 'pedro.limachi@correo.com', 'Vive con su pareja, ambos con empleo formal', 2, 4500, 'Variedad de alimentos', 'rechazada', 'Los ingresos declarados superan el límite para recibir ayuda alimentaria.', null, admin);

    const beneficiario = (nombre, direccion, correo, miembros, ingreso, condiciones, solicitudId) =>
      q(
        `INSERT INTO beneficiarios (nombre, direccion, correo, miembros_familia, ingreso_mensual, condiciones, activo, solicitud_id)
         VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7) RETURNING id`,
        [nombre, direccion, correo, miembros, ingreso, condiciones, solicitudId]
      );
    const b1 = await beneficiario('Familia Rojas Condori', 'Calle Linares', 'rojas@correo.com', 4, 700, 'Madre soltera con tres hijos', null);
    const b2 = await beneficiario('Familia Mendoza Vargas', 'Calle Sucre', 'mendoza@correo.com', 6, 900, 'Familia numerosa con un solo ingreso', solAprobada);
    const b3 = await beneficiario('Familia Torrez Choque', 'Calle Potosí', 'torrez@correo.com', 3, 500, 'Padre desempleado', null);
    const b4 = await beneficiario('Familia Gutiérrez Apaza', 'Calle Yanacocha', 'gutierrez@correo.com', 5, 800, 'Vivienda precaria', null);
    const b5 = await beneficiario('Familia Flores Limachi', 'Calle Jaén', 'flores@correo.com', 2, 400, 'Adultos mayores', null);

    const entrega = (beneficiarioId, donacionId, cantidad, dias, observacion) =>
      q(
        `INSERT INTO entregas (beneficiario_id, donacion_id, voluntario_id, cantidad, observacion, fecha_entrega)
         VALUES ($1,$2,$3,$4,$5, now() - make_interval(days => $6::int)) RETURNING id`,
        [beneficiarioId, donacionId, vol1, cantidad, observacion, dias]
      );
    await entrega(b1, arroz, 10, 40, 'Primera entrega');
    await entrega(b1, arroz, 10, 5, 'Entrega mensual');
    await entrega(b2, leche, 30, 30, 'Entrega para los niños');
    await entrega(b3, atun, 30, 10, null);
    await entrega(b4, enlatados, 20, 20, null);
    await entrega(b5, aceite, 10, 3, null);

    const sedes = [
      ['Sede Central', 'Avenida Principal 123', 'Lunes a viernes, 8:00 a 17:00', '2-2222222'],
      ['Sede Norte', 'Calle Los Olivos 45', 'Lunes a sábado, 9:00 a 14:00', '2-3333333'],
      ['Sede Sur', 'Avenida del Mercado 780', 'Martes a domingo, 10:00 a 16:00', '2-4444444'],
    ];
    for (const sede of sedes) {
      await cliente.query('INSERT INTO sedes (nombre, direccion, horario, telefono) VALUES ($1,$2,$3,$4)', sede);
    }
    const datos = [
      'Un tercio de los alimentos producidos en el mundo se desperdicia cada año.',
      'Una sola lata de legumbres puede aportar proteínas para toda una comida familiar.',
      'Donar alimentos antes de su fecha de vencimiento reduce el desperdicio y alimenta a más familias.',
      'El arroz es el alimento básico de más de la mitad de la población mundial.',
      'Compartir una comida fortalece los lazos de una comunidad.',
      'Los alimentos enlatados pueden conservarse seguros por años si la lata está intacta.',
      'La leche en caja cerrada dura meses sin refrigeración.',
      'Un voluntario puede ayudar a entregar alimentos a decenas de familias en un solo mes.',
    ];
    for (const texto of datos) {
      await cliente.query('INSERT INTO datos_curiosos (texto) VALUES ($1)', [texto]);
    }

    await cliente.query('COMMIT');
    console.log('Semillas cargadas correctamente.');
  } catch (error) {
    await cliente.query('ROLLBACK').catch(() => {});
    console.error('Error al sembrar la base de datos:', error.message);
    process.exitCode = 1;
  } finally {
    cliente.release();
    await pool.end();
  }
};

sembrar();
