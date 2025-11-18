# TechStore API  
### E-Commerce Backend (Node.js + Express + MongoDB + JWT)

TechStore es una API RESTful desarrollada para un e-commerce moderno de productos tecnológicos.  
Incluye autenticación segura, control de roles, CRUD de productos y sistema de pedidos con control de stock.

Este proyecto forma parte de un parcial integrador evaluado en:
- Programación en Node.js / Express  
- Arquitectura modular  
- Seguridad y JWT  
- Testing con Jest + Supertest  
- Uso de MongoDB y Mongoose  

---

# Tecnologías utilizadas

- **Node.js**
- **Express.js**
- **MongoDB + Mongoose**
- **JWT para autenticación**
- **Bcryptjs para hash de contraseñas**
- **Jest + Supertest para testing**
- **Dotenv (env vars)**
- **Nodemon (dev mode)**

---

# Estructura del proyecto

```
/ecommerce-api
│── server.js
│── .env
│── package.json
│── .gitignore
│
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
│
└── src
    │── app.js
    │── config/db.js
    │── controllers/
    │── middlewares/
    │── models/
    │── routes/
    └── __tests__/
```

Arquitectura organizada y escalable, siguiendo buenas prácticas de Express.

---

# Autenticación & Seguridad

La API utiliza:
- Tokens **JWT**  
- Middleware de autenticación  
- Middleware de roles (`admin` / `cliente`)  
- Contraseñas encriptadas con **bcryptjs**

---

# Endpoints principales

# **Auth**

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registrar nuevo usuario |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Obtener perfil del usuario autenticado |

---

# **Productos**

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| GET | `/api/products` | Público | Listar productos |
| GET | `/api/products/:id` | Público | Ver detalle |
| POST | `/api/products` | Admin | Crear producto |
| PUT | `/api/products/:id` | Admin | Editar producto |
| DELETE | `/api/products/:id` | Admin | Eliminar producto |

---

# **Pedidos**

| Método | Ruta | Rol | Descripción |
|--------|------|------|-------------|
| POST | `/api/orders` | Cliente/Admin | Crear pedido |
| GET | `/api/orders/mios` | Cliente/Admin | Ver pedidos propios |
| GET | `/api/orders` | Admin | Ver todos los pedidos |
| PUT | `/api/orders/:id/estado` | Admin | Cambiar estado |

---

# Testing

Ejecutar los tests:

```
npm test
```

Incluye pruebas para:
- Estado de la API
- Endpoints básicos  
- Validaciones

---

# Cómo ejecutar el proyecto

### 1. Clonar el repositorio
```
git clone https://github.com/usuario/techstore-api.git
```

### 2. Instalar dependencias
```
npm install
```

### 3. Configurar variables de entorno

Crear archivo `.env`:

```
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/ecommerce
JWT_SECRET=miclaveultrasecreta
```

### 4. Iniciar servidor
```
npm run dev
```

Servidor corriendo en:  
👉 `http://localhost:4000`

---

# Frontend incluido (estético y responsive)

El proyecto incluye un frontend básico ubicado en `/frontend` que consume la API y muestra:

- Lista de productos en tiempo real  
- Estilos modernos (UI oscura)  
- Diseño profesional con la marca “TechStore”

Abrir el front con **Live Server**:

1. Abrir `frontend/index.html`
2. Click derecho → *Open with Live Server*