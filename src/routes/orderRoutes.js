const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

// Cliente: crear pedido y ver sus pedidos
router.post('/', authMiddleware, authorizeRoles('cliente', 'admin'), orderController.crearPedido);
router.get('/mios', authMiddleware, authorizeRoles('cliente', 'admin'), orderController.obtenerMisPedidos);

// Admin: ver todos y actualizar estado
router.get('/', authMiddleware, authorizeRoles('admin'), orderController.obtenerTodosLosPedidos);
router.put('/:id/estado', authMiddleware, authorizeRoles('admin'), orderController.actualizarEstadoPedido);

module.exports = router;
