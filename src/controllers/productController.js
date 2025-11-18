const Product = require('../models/Product');

exports.crearProducto = async (req, res, next) => {
  try {
    const producto = await Product.create(req.body);
    res.status(201).json({
      mensaje: 'Producto creado',
      producto
    });
  } catch (error) {
    next(error);
  }
};

exports.obtenerProductos = async (req, res, next) => {
  try {
    const productos = await Product.find().sort({ createdAt: -1 });
    res.json(productos);
  } catch (error) {
    next(error);
  }
};

exports.obtenerProductoPorId = async (req, res, next) => {
  try {
    const producto = await Product.findById(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(producto);
  } catch (error) {
    next(error);
  }
};

exports.actualizarProducto = async (req, res, next) => {
  try {
    const producto = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({
      mensaje: 'Producto actualizado',
      producto
    });
  } catch (error) {
    next(error);
  }
};

exports.eliminarProducto = async (req, res, next) => {
  try {
    const producto = await Product.findByIdAndDelete(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto eliminado' });
  } catch (error) {
    next(error);
  }
};
