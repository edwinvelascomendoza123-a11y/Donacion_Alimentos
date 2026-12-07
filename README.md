# Banco Alimentario

Sistema web para registrar donaciones de alimentos, controlar inventario y vencimientos, gestionar solicitudes de ayuda y registrar entregas.

- **Frontend:** React + Vite, react-router-dom, axios
- **Backend:** Node.js + Express (ESM)
- **Base de datos:** PostgreSQL (`pg`)

## Requisitos
- Node.js 18 o superior
- PostgreSQL (en pgAdmin, servidor "Dona Alimentos", host `localhost`, puerto `5432`)

## Instalación

### 1. Base de datos
Crea una base vacía llamada **ComparteDonacion** (en pgAdmin: clic derecho en Databases → Create → Database).

### 2. Backend
```bash
cd backend
cp .env.example .env     # edita DB_PASSWORD y JWT_SECRET
npm install
npm run db:seed          # crea las tablas y carga los datos de ejemplo
npm run dev              # http://localhost:4000/api
```
`npm run db:init` crea solo las tablas (sin datos). El seed es idempotente: ejecutarlo de nuevo no duplica nada.

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

## Cuentas de ejemplo
| Rol | Usuario / correo | Contraseña |
|---|---|---|
| Administrador | `admin` | `Admin123*` |
| Voluntario | `voluntario1@correo.com`, `voluntario2@correo.com` | `Volun123*` |
| Donador | `donador1@correo.com`, `donador2@correo.com`, `donador3@correo.com` | `Donador123*` |

## Reglas de negocio (se validan en una sola transacción con `SELECT ... FOR UPDATE`)
- **R1** No se entregan donaciones vencidas → 409.
- **R2** No se entrega más que `cantidad_disponible` → 409.
- **R3** No se repite entrega a la misma familia dentro de `DIAS_ENTRE_ENTREGAS` (15) → 409.
- **R4** Alertas de vencimiento con `DIAS_ALERTA_VENCIMIENTO` (7); las vencidas se marcan automáticamente.

## Pruebas rápidas con los datos de ejemplo (voluntario1)
- **Entrega válida:** familia *Mendoza Vargas* + *Arroz*, cantidad 5.
- **R1:** cualquier familia elegible + *Pan* o *Frutas* (aparecen como VENCIDO).
- **R2:** *Mendoza Vargas* (o *Gutiérrez Apaza*) + *Arroz* con cantidad 9999.
- **R3:** *Rojas Condori* (recibió hace 5 días) o repetir la entrega a *Mendoza Vargas* recién hecha.

## Correo
Si `MAIL_HOST` está vacío, en desarrollo los correos (rechazo de solicitud y contraseña temporal) se muestran en la consola del backend. Para enviarlos de verdad completa `MAIL_*` en `backend/.env`.

## Estructura
`backend/src` (config, database, models, controllers, routes, services, middlewares, validators, utils) y `frontend/src` (context, api, components, pages, styles.css). La paleta del diseño usa únicamente `#06141B`, `#11212D`, `#253745`, `#4A5C6A`, `#9BA8AB` y `#CCD0CF`.
