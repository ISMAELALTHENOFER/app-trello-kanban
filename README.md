# Kanban Flow

> **Gestión de tareas estilo Trello** — Tablero Kanban moderno para equipos de desarrollo.

Aplicación web para gestionar tareas mediante un tablero Kanban de 3 columnas (Por hacer, En curso, Terminado) con drag & drop, creación/edición/eliminación de tarjetas, persistencia en MySQL y diseño UI/UX premium.

---

## Tecnologías

| Capa        | Tecnología                                  |
|-------------|---------------------------------------------|
| Backend     | Node.js + Express                           |
| Frontend    | HTML + Tailwind CSS (CDN) + Vanilla JS      |
| Base de datos | MySQL                                      |
| Conexión DB | `mysql2` con pool de conexiones             |
| Drag & Drop | SortableJS                                  |
| Tipografía  | Unbounded + DM Sans (Google Fonts)          |

## Requisitos

- **Node.js** >= 18
- **MySQL** 8.0
- **npm**

## Instalación

```bash
git clone <repo-url>
cd app-trello-kanban
npm install
cp .env.example .env
# Editar .env con tus credenciales MySQL
```

## Configuración

Crear un archivo `.env` en la raíz del proyecto:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_contraseña
DB_NAME=trello_kanban
PORT=3000
```

> **Importante:** El archivo `.env` contiene credenciales sensibles y **no debe versionarse** (ya está en `.gitignore`).

## Base de Datos

La aplicación crea automáticamente la base de datos y la tabla al iniciar. Para hacerlo manualmente:

```bash
npm run db:init
```

### Schema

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

## Uso

```bash
# Iniciar servidor de producción
npm start

# Iniciar con reinicio automático (desarrollo)
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Funcionalidades

### Tablero Kanban
- **3 columnas**: Por hacer, En curso, Terminado
- **Drag & drop** entre columnas con SortableJS
- **Animaciones staggered** al cargar tarjetas
- **Estados vacíos** elegantes por columna

### Gestión de tarjetas
- **Crear**: Modal con título, descripción, tomado por, prioridad y etiqueta
- **Editar**: Click en tarjeta para modificar cualquier campo
- **Eliminar**: Click en icono ✕ con confirmación
- **Reorder**: Arrastrar dentro de la misma columna

### Diseño UI/UX
- **Dark mode** premium con glassmorphism
- **Tipografía**: Unbounded (display) + DM Sans (body)
- **Paleta**: Cian teal + coral sobre fondo oscuro
- **Grid background** + orbes flotantes animados
- **Micro-interacciones** y transiciones fluidas
- **Responsive** mobile-first

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/health` | Health check del servidor |
| `GET` | `/api/cards` | Lista todas las tarjetas |
| `GET` | `/api/cards/:id` | Obtiene tarjeta por ID |
| `POST` | `/api/cards` | Crea una nueva tarjeta |
| `PUT` | `/api/cards/:id` | Actualiza una tarjeta |
| `DELETE` | `/api/cards/:id` | Elimina una tarjeta |
| `PATCH` | `/api/cards/:id/move` | Mueve tarjeta a otra columna |
| `PATCH` | `/api/cards/reorder` | Reordena tarjetas en batch |

### Ejemplo de creación

```json
{
  "title": "Implementar login",
  "taskDescription": "Crear pantalla de autenticación con JWT",
  "description": "Juan Pérez",
  "priority": "high",
  "tags": ["backend"]
}
```

## Estructura del proyecto

```
app-trello-kanban/
├── app.js                    # Punto de entrada
├── package.json
├── .env                      # Variables de entorno (no versionado)
├── .env.example              # Ejemplo de variables de entorno
├── .gitignore
├── README.md
├── AGENTS.md                 # Guía para agentes de IA
├── FLOW.md                   # Documentación de flujo
├── src/
│   ├── config/
│   │   ├── db.js             # Pool de conexión MySQL
│   │   └── initDb.js         # Inicialización de DB y tablas
│   ├── middleware/
│   │   └── errorHandler.js   # Manejador de errores global
│   ├── repositories/
│   │   └── cardRepository.js # Acceso a datos (SQL)
│   ├── routes/
│   │   └── cards.js          # Rutas del API
│   ├── services/
│   │   └── cardService.js    # Lógica de negocio
│   └── utils/
│       └── errors.js         # Clases de error personalizadas
└── views/
    └── index.html            # Interfaz de usuario (SPA)
```

## Licencia

Este proyecto es de uso personal/educativo.
