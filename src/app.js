const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./config/db'); // conecta a Mongo

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

// Ruta de salud (para testing)
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', mensaje: 'TechStore API funcionando correctamente' });
});

// Rutas principales
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Middleware de errores (siempre al final)
app.use(errorHandler);

module.exports = app;
