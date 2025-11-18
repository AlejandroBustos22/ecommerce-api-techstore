// Middleware de manejo de errores centralizado
const errorHandler = (err, req, res, next) => {
  console.error('❌ ERROR:', err);

  const statusCode = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    mensaje,
  });
};

module.exports = errorHandler;
