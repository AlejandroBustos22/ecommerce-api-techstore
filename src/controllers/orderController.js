const Order = require('../models/Order');
const Product = require('../models/Product');

exports.crearPedido = async (req, res, next) => {
  try {
    const { items } = req.body; // [{ productoId, cantidad }]

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ mensaje: 'El pedido debe tener al menos un ítem' });
    }

    let total = 0;
    const itemsProcesados = [];

    for (const item of items) {
      const producto = await Product.findById(item.productoId);
      if (!producto) {
        return res.status(404).json({ mensaje: `Producto no encontrado: ${item.productoId}` });
      }

      if (producto.stock < item.cantidad) {
        return res
          .status(400)
          .json({ mensaje: `Stock insuficiente para el producto ${producto.nombre}` });
      }

      // Descontar stock
      producto.stock -= item.cantidad;
      await producto.save();

      const precioUnitario = producto.precio;
      total += precioUnitario * item.cantidad;

      itemsProcesados.push({
        producto: producto._id,
        cantidad: item.cantidad,
        precioUnitario
      });
    }

    const pedido = await Order.create({
      usuario: req.usuario.id,
      items: itemsProcesados,
      total
    });

    res.status(201).json({
      mensaje: 'Pedido creado correctamente',
      pedido
    });
  } catch (error) {
    next(error);
  }
};

exports.obtenerMisPedidos = async (req, res, next) => {
  try {
    const pedidos = await Order.find({ usuario: req.usuario.id }).populate('items.producto');
    res.json(pedidos);
  } catch (error) {
    next(error);
  }
};

exports.obtenerTodosLosPedidos = async (req, res, next) => {
  try {
    const pedidos = await Order.find().populate('usuario').populate('items.producto');
    res.json(pedidos);
  } catch (error) {
    next(error);
  }
};

exports.actualizarEstadoPedido = async (req, res, next) => {
  try {
    const { estado } = req.body;

    const pedido = await Order.findByIdAndUpdate(
      req.params.id,
      { estado },
      { new: true, runValidators: true }
    ).populate('usuario');

    if (!pedido) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    res.json({
      mensaje: 'Estado de pedido actualizado',
      pedido
    });
  } catch (error) {
    next(error);
  }
};
