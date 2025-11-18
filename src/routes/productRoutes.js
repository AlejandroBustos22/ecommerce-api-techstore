const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

// Público: ver productos
router.get('/', productController.obtenerProductos);
router.get('/:id', productController.obtenerProductoPorId);

// Solo admin: CRUD completo
router.post('/', authMiddleware, authorizeRoles('admin'), productController.crearProducto);
router.put('/:id', authMiddleware, authorizeRoles('admin'), productController.actualizarProducto);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), productController.eliminarProducto);

module.exports = router;
