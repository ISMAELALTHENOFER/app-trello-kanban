# AGENTS.md — Kanban Flow

## Build / Dev Commands

```bash
npm install          # Instalar dependencias
npm start            # Iniciar servidor (producción)
npm run dev          # Iniciar con auto-reinicio (desarrollo)
npm run db:init      # Crear DB y tablas manualmente
```

No hay tests, linters ni typecheckers configurados.

## Project Structure

```
app.js                              # Entry point: Express + initDB + rutas
src/
  config/
    db.js                           # MySQL pool (mysql2/promise)
    initDb.js                       # CREATE DATABASE + TABLE cards
  middleware/
    errorHandler.js                 # AppError global handler + 404
  repositories/
    cardRepository.js               # Data access layer (raw SQL via mysql2)
  routes/
    cards.js                        # Express Router (CRUD + move + reorder)
  services/
    cardService.js                  # Business logic + validación
  utils/
    errors.js                       # AppError, ValidationError, NotFoundError
views/
  index.html                        # SPA: Tailwind CDN + SortableJS CDN + Vanilla JS
.env                                # Variables de entorno (gitignored)
```

## Environment Variables

| Variable       | Requerida | Default | Descripción         |
|----------------|-----------|---------|---------------------|
| `DB_HOST`      | Sí        | —       | MySQL host          |
| `DB_PORT`      | Sí        | 3306    | MySQL port          |
| `DB_USER`      | Sí        | —       | MySQL user          |
| `DB_PASSWORD`  | Sí        | —       | MySQL password      |
| `DB_NAME`      | Sí        | —       | Database name       |
| `PORT`         | No        | 3000    | HTTP server port    |

## Code Style Guidelines

### General

- **CommonJS**: `require` / `module.exports`.
- **`const`** por defecto, `let` solo si se reasigna.
- **`async/await`** + `try/catch` + `next(err)` en routes.
- **`camelCase`** en JS, **`snake_case`** en DB/API JSON.
- **Semicolons**: requeridos.
- **Quotes**: single quotes. Backticks solo para interpolación.

### Imports

```js
const { Router } = require('express');
const pool = require('../config/db');
const { ValidationError } = require('../utils/errors');
```

### Arquitectura — Capas

1. **Route** → delega a service, errors via `next(err)`.
2. **Service** → validación + lógica de negocio, lanza `AppError`.
3. **Repository** → SQL crudo con `pool.execute`, devuelve objetos planos.
4. **Middleware** → error handler global.

### Error Handling

- `ValidationError` (400) — input inválido.
- `NotFoundError` (404) — recurso faltante.
- `AppError` (500) — otros errores.
- Errores no controlados → 500 con mensaje genérico.

### Seguridad

- Credenciales solo en `.env` (gitignored).
- Queries parametrizadas con `pool.execute(query, params)`.
- Headers: `X-Content-Type-Options`, `X-Frame-Options`.

### Frontend (views/index.html)

- **Tailwind CSS** via CDN, **SortableJS** via CDN, **Font Awesome** via CDN.
- **Vanilla JS**: funciones globales, API calls con `fetch()`.
- **Tipografía**: Unbounded (títulos) + DM Sans (cuerpo).
- **Paleta**: Cian teal (`#00f0ff`) como acento principal, coral como secundario.
- Glassmorphism dark + grid background + orbs flotantes + staggered animations.
- Drag & drop entre columnas con SortableJS.
- CRUD completo desde una sola página.

### MySQL Table

```sql
CREATE TABLE cards (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  task_description TEXT,
  priority ENUM('low','medium','high','critical') DEFAULT 'medium',
  tags JSON DEFAULT ('[]'),
  column_id VARCHAR(20) NOT NULL DEFAULT 'todo',
  `order` INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## API REST

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/cards` | Listar todas las tarjetas |
| GET | `/api/cards/:id` | Obtener tarjeta por ID |
| POST | `/api/cards` | Crear tarjeta |
| PUT | `/api/cards/:id` | Actualizar tarjeta |
| DELETE | `/api/cards/:id` | Eliminar tarjeta |
| PATCH | `/api/cards/:id/move` | Mover a otra columna |
| PATCH | `/api/cards/reorder` | Reordenar en batch |
| GET | `/health` | Health check |

## Card JSON (API response)

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string|null",
  "taskDescription": "string|null",
  "priority": "low|medium|high|critical",
  "tags": ["string"],
  "columnId": "todo|in-progress|done",
  "order": 0,
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp"
}
```

## Drag & Drop Flow

1. SortableJS `onEnd` → captura cardId, columna destino, nueva posición
2. Estado local se actualiza inmediatamente (optimista)
3. `PATCH /api/cards/reorder` envía batch de updates
4. Backend ejecuta transacción MySQL (`batchReorder`)
5. Columnas se re-renderizan

## Installed Skills (skills-lock.json)

- `frontend-design` — Guía de diseño UI/UX (antropics/skills)
- `nodejs-backend-patterns` — Patrones de backend Node.js
- `nodejs-express-server` — Configuración de servidor Express
- `accessibility`, `seo` — Accesibilidad y SEO
