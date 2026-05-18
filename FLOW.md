# Flujo de la Aplicación — Kanban Flow

## Arquitectura General

```
┌─────────────────────────────────────────────────────────────┐
│                    Navegador                                 │
│  http://localhost:3000                                       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  views/index.html (SPA)                               │  │
│  │  ┌──────────┐ ┌──────────────┐ ┌───────────────────┐  │  │
│  │  │  Tailwind │ │  SortableJS  │ │  Vanilla JS       │  │  │
│  │  │  CSS CDN  │ │  (drag&drop) │ │  (fetch API)      │  │  │
│  │  └──────────┘ └──────────────┘ └────────┬──────────┘  │  │
│  └──────────────────────────────────────────┼────────────┘  │
└─────────────────────────────────────────────┼───────────────┘
                                               │ GET/POST/PUT/DELETE/PATCH
                                               │ /api/cards/*
┌──────────────────────────────────────────────┼───────────────┐
│               Express Server :3000            │               │
│  ┌──────────────┐  ┌──────────────┐  ┌───────▼────────────┐ │
│  │   Routes      │  │  Middleware   │  │  cardRepository    │ │
│  │   /api/cards  │──┤  errorHandler│──┤  (mysql2 pool)     │ │
│  │               │  │  notFound    │  │                    │ │
│  └──────────────┘  └──────────────┘  └───────┬────────────┘ │
│                                               │              │
│  ┌────────────────────────────────────────────┼──────────┐   │
│  │  cardService (validación + lógica)         │          │   │
│  └────────────────────────────────────────────┘          │   │
└──────────────────────────────────────────────────────────┼───┘
                                                            ▼
                                                   ┌──────────────────┐
                                                   │     MySQL         │
                                                   │  Base: trello_kanban│
                                                   │  Tabla: cards     │
                                                   │  Puerto: 3306     │
                                                   └──────────────────┘
```

## Flujo de Datos

### 1. Inicialización
```
1. app.js arranca → require('dotenv').config()
2. initDb() se ejecuta:
   a. CREATE DATABASE IF NOT EXISTS trello_kanban
   b. CREATE TABLE IF NOT EXISTS cards
   c. ALTER TABLE cards DROP COLUMN IF EXISTS due_date (migración legacy)
3. Servidor Express escucha en :3000
4. Navegador carga views/index.html → HTML + CSS + JS
5. loadCards() → fetch GET /api/cards → obtiene todas las tarjetas
6. renderBoard() → renderiza 3 columnas con sus tarjetas
7. initSortable() → configura SortableJS en cada columna
```

### 2. Crear Tarjeta
```
1. Usuario hace clic en "NUEVA TAREA"
2. openForm() → modal con formulario (título, descripción, tomado por, prioridad, etiqueta)
3. Usuario completa y envía → handleFormSubmit()
4. saveCard() → fetch POST /api/cards → { title, taskDescription, description, priority, tags }
5. Backend:
   a. cardService.create() valida título
   b. cardRepository.create() → INSERT INTO cards
   c. Retorna card creado (con UUID y order auto)
6. Se agrega al array local → renderBoard() re-renderiza columna
7. Animación staggered en nueva tarjeta
```

### 3. Editar Tarjeta
```
1. Usuario hace clic en una tarjeta
2. openForm(card) → modal precargado con datos existentes
3. Usuario modifica campos y guarda → handleFormSubmit()
4. saveCard() → fetch PUT /api/cards/:id → { title?, taskDescription?, description?, priority?, tags? }
5. Backend actualiza solo los campos enviados
6. Se reemplaza en array local → renderBoard()
```

### 4. Eliminar Tarjeta
```
1. Usuario hace clic en ✕ (solo visible en hover)
2. Confirmación (confirm()) → si acepta:
3. Animación: opacidad 0 + translateY (feedback visual inmediato)
4. fetch DELETE /api/cards/:id
5. Backend: cardRepository.deleteById() → DELETE FROM cards WHERE id = ?
6. Se elimina del array local → renderBoard()
```

### 5. Drag & Drop (Mover entre columnas)
```
1. Usuario arrastra tarjeta a otra columna (o reordena dentro)
2. SortableJS.onEnd() dispara:
   a. Obtiene cardId, columna destino (to), columna origen (from)
   b. Actualiza card.columnId y card.order local
   c. Calcula updates para TODAS las cards afectadas
   d. renderBoardWithoutAnim() → re-renderiza sin animaciones
3. fetch PATCH /api/cards/reorder → { updates: [{ id, columnId, order }] }
4. Backend:
   a. cardRepository.batchReorder() inicia transacción MySQL
   b. UPDATE cards SET column_id = ?, order = ? WHERE id = ? (por cada card)
   c. COMMIT si todo OK, ROLLBACK si error
```

## Arquitectura por Capas (Backend)

### Route → src/routes/cards.js
Recibe request HTTP, delega a service, envía respuesta o error via `next(err)`.

| Método | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/cards` | `cardService.list()` |
| GET | `/api/cards/:id` | `cardService.getById(id)` |
| POST | `/api/cards` | `cardService.create(body)` |
| PUT | `/api/cards/:id` | `cardService.update(id, body)` |
| DELETE | `/api/cards/:id` | `cardService.deleteById(id)` |
| PATCH | `/api/cards/:id/move` | `cardService.move(id, body)` |
| PATCH | `/api/cards/reorder` | `cardService.reorder(body.updates)` |

### Service → src/services/cardService.js
- Validación de datos (título requerido, largo máximo, columnas válidas)
- Lógica de negocio (calcular order, generar UUID)
- Lanza `ValidationError` o `NotFoundError`
- Delega al repository para operaciones DB

### Repository → src/repositories/cardRepository.js
- SQL crudo con `pool.execute(query, params)` (parametrizado, seguro)
- Transformación `cardFromDb(row)` → convierte `snake_case` DB a `camelCase` JS
- `batchReorder()` usa transacción MySQL (`BEGIN` / `COMMIT` / `ROLLBACK`)
- Pool de conexiones con `waitForConnections: true, connectionLimit: 10`

### Middleware → src/middleware/errorHandler.js
- `errorHandler`: Si error es `AppError`, responde con su status. Si no, 500 genérico.
- `notFound`: 404 para rutas no existentes.

## Frontend (views/index.html)

### Estructura
```
index.html (SPA)
├── Tailwind CSS (CDN) — clases utilitarias + configuración custom
├── Font Awesome (CDN) — iconos
├── SortableJS (CDN) — drag & drop
├── Google Fonts: Unbounded (display) + DM Sans (body)
├── Estilos inline en <style>: glassmorphism, orbs, animaciones, grid background
└── JavaScript inline en <script>:
    ├── CONSTANTES: COLUMNS, PRIORITIES
    ├── Estado: cards[], editingCard, sortableInstances[]
    ├── API: async function api(path, opts)
    ├── CRUD: loadCards(), saveCard(), deleteCard()
    ├── Render: renderBoard(), renderBoardWithoutAnim(), cardHtml()
    ├── Sortable: initSortable()
    ├── Modal: openForm(), handleFormSubmit(), closeForm()
    └── Load: loadCards() al final
```

### Funciones clave

| Función | Rol |
|---------|-----|
| `api(path, opts)` | Wrapper fetch con JSON headers + error handling |
| `loadCards()` | GET /api/cards → renderBoard() |
| `renderBoard()` | Renderiza 3 columnas con cards o empty states + initSortable() |
| `renderBoardWithoutAnim()` | Igual que renderBoard pero sin animaciones (para drag) |
| `cardHtml(card)` | Genera HTML de una tarjeta (título, descripción, tags, prioridad) |
| `initSortable()` | Configura SortableJS en cada columna (group, animation, onEnd) |
| `saveCard(data)` | POST (crear) o PUT (editar) según editingCard |
| `deleteCard(id)` | DELETE con confirmación + animación de salida |
| `openForm(card?)` | Abre modal con formulario (vacío para crear, precargado para editar) |
| `handleFormSubmit(e)` | Lee FormData, construye payload, llama saveCard() |
| `closeForm()` | Cierra modal, limpia estado |

### Diseño UI/UX
- **Tipografía**: Unbounded (display) para títulos y etiquetas — DM Sans (body) para contenido
- **Paleta**: Fondo `#050510`, acento cian `#00f0ff`, acento coral `#ff6b35`
- **Efectos**:
  - Glassmorphism con `backdrop-filter: blur(20px)` y bordes cian translúcidos
  - Grid background con `linear-gradient` + orbes flotantes animados
  - Cards con `card-hover`: elevación 4px + glow cian en hover
  - Staggered entries con `animation-delay` escalonado
  - Modal con `scale + translateY` animation (cubic-bezier custom)
  - Drag ghost con opacidad reducida (`.sortable-ghost`)

### Navegación
- Sin router — todo en una sola página
- Modal overlay para formularios
- Sin dependencias JS externas excepto SortableJS

## API REST

| Método | Endpoint | Body | Respuesta |
|--------|----------|------|-----------|
| GET | `/api/cards` | — | `Card[]` |
| GET | `/api/cards/:id` | — | `Card` |
| POST | `/api/cards` | `{ title, taskDescription?, description?, priority?, tags? }` | `Card` |
| PUT | `/api/cards/:id` | `{ title?, taskDescription?, description?, priority?, tags? }` | `Card` |
| DELETE | `/api/cards/:id` | — | `{ success: true }` |
| PATCH | `/api/cards/:id/move` | `{ columnId, order }` | `Card` |
| PATCH | `/api/cards/reorder` | `{ updates: [{ id, columnId, order }] }` | `{ success: true }` |
| GET | `/api/health` | — | `{ status: 'ok' }` |

## Esquema de Base de Datos

```sql
cards
├── id               VARCHAR(36)   PRIMARY KEY    (UUID v4)
├── title            VARCHAR(255)  NOT NULL
├── description      TEXT          NULL            (nombre de quien toma la tarea)
├── task_description TEXT          NULL            (descripción detallada de la tarea)
├── priority         ENUM('low','medium','high','critical')  DEFAULT 'medium'
├── tags             JSON          DEFAULT '[]'
├── column_id        VARCHAR(20)   DEFAULT 'todo'  (todo | in-progress | done)
├── order            INT           DEFAULT 0        (posición dentro de la columna)
├── created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
└── updated_at       TIMESTAMP     ON UPDATE CURRENT_TIMESTAMP
```

## Drag & Drop Flow (detallado)

```
1. Usuario inicia drag sobre una tarjeta
2. SortableJS agrega clase .sortable-ghost (feedback visual: opacidad 15%)
3. Usuario suelta la tarjeta
4. SortableJS.onEnd():
   a. Obtiene cardId (data-id), to (columna destino), from (columna origen)
   b. Actualiza estado local (card.columnId, card.order)
   c. Recalcula order de todas las cards en columna destino (y origen si distinta)
   d. renderBoardWithoutAnim() → re-renderiza sin animaciones
5. fetch PATCH /api/cards/reorder con { updates: [{ id, columnId, order }] }
6. Backend:
   a. cardService.reorder() valida el array
   b. cardRepository.batchReorder() ejecuta transacción:
      - UPDATE cards SET ... WHERE id = ? (por cada card)
      - Si todo OK → COMMIT
      - Si error → ROLLBACK
7. Frontend no espera respuesta para mantener fluidez (optimista)
```

## Manejo de Errores

```
Backend:
┌─────────────┐     ┌────────────────┐     ┌──────────────────┐
│  Route       │────→│  Service        │────→│  Repository      │
│  try/catch   │     │  throws AppError│     │  pool.execute()  │
│  next(err)   │     │                 │     │                  │
└──────┬───────┘     └────────────────┘     └──────────────────┘
       │ error
       ▼
┌──────────────────┐
│ errorHandler.js   │
│ AppError → status │
│ Otro → 500        │
└──────────────────┘

Frontend:
fetch → !res.ok → throw Error(err.message) → catch → alert()
```

### Clases de error (src/utils/errors.js)
| Clase | Status | Uso |
|-------|--------|-----|
| `ValidationError` | 400 | Título vacío, columna inválida, etc. |
| `NotFoundError` | 404 | Tarjeta no existe |
| `AppError` | 500 | Otros errores conocidos |
