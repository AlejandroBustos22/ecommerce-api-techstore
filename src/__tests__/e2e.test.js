process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/ecommerce_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';
process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

describe('E-Commerce API - flujo completo', () => {
  let adminToken;
  let clientToken;
  let adminId;
  let clientId;
  let productId;
  let orderId;

  beforeAll(async () => {
    // db.js ya se ejecuta al requerir app y abre la conexión con process.env.MONGO_URI
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI);
    }

    await User.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
  });

  afterAll(async () => {
    try {
      await mongoose.connection.dropDatabase();
    } catch (e) {
      // ignorar si falla el drop en entornos donde no se permite
    }
    await mongoose.connection.close();
  });

  test('Registro y login de cliente', async () => {
    const email = 'cliente@test.com';
    const password = '123456';

    const resRegister = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Cliente Test', email, password });

    expect(resRegister.statusCode).toBeGreaterThanOrEqual(200);
    expect(resRegister.statusCode).toBeLessThan(300);

    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(resLogin.statusCode).toBe(200);
    expect(resLogin.body).toHaveProperty('token');
    expect(resLogin.body).toHaveProperty('usuario');

    clientToken = resLogin.body.token;
    clientId = resLogin.body.usuario._id;
  });

  test('Registro de admin y login como admin', async () => {
    const email = 'admin@test.com';
    const password = '123456';

    const resRegister = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Admin Test', email, password });

    expect(resRegister.statusCode).toBeGreaterThanOrEqual(200);
    expect(resRegister.statusCode).toBeLessThan(300);

    // Forzamos rol admin en BD (por si el endpoint no permite crearlo directo)
    const adminUser = await User.findOneAndUpdate(
      { email },
      { rol: 'admin' },
      { new: true }
    );
    expect(adminUser).not.toBeNull();
    expect(adminUser.rol).toBe('admin');

    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(resLogin.statusCode).toBe(200);
    expect(resLogin.body).toHaveProperty('token');
    expect(resLogin.body).toHaveProperty('usuario');

    adminToken = resLogin.body.token;
    adminId = resLogin.body.usuario._id;
  });

  test('El cliente NO puede crear productos', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        nombre: 'Notebook Prohibida',
        descripcion: 'No debería crearse',
        precio: 999,
        stock: 5,
      });

    expect(res.statusCode).toBeGreaterThanOrEqual(401);
    expect(res.statusCode).toBeLessThan(500); // 401 o 403 normalmente
  });

  test('El admin crea un producto', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Notebook Gamer RTX',
        descripcion: 'Notebook potente con GPU RTX',
        precio: 1500,
        stock: 10,
        categoria: 'notebooks',
        imagen: 'https://techstore.com/notebook.jpg',
      });

    expect(res.statusCode).toBeGreaterThanOrEqual(200);
    expect(res.statusCode).toBeLessThan(300);

    const productoEnDb = await Product.findOne({ nombre: 'Notebook Gamer RTX' });
    expect(productoEnDb).not.toBeNull();
    expect(productoEnDb.precio).toBe(1500);

    productId = productoEnDb._id.toString();
  });

  test('Listar productos devuelve al menos uno', async () => {
    const res = await request(app).get('/api/products');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('El cliente crea un pedido a partir del producto', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        items: [
          {
            productoId: productId,
            cantidad: 2,
          },
        ],
      });

    expect(res.statusCode).toBeGreaterThanOrEqual(200);
    expect(res.statusCode).toBeLessThan(300);
    expect(res.body).toHaveProperty('pedido');

    orderId = res.body.pedido._id;

    const pedidoDb = await Order.findById(orderId).populate('items.producto');
    expect(pedidoDb).not.toBeNull();

    // Verificamos que haya un usuario asociado (no nulo)
    expect(pedidoDb.usuario).toBeDefined();

    // Verificamos que el producto del ítem es el que creamos antes
    expect(pedidoDb.items[0].producto._id.toString()).toBe(productId.toString());

    // Estado inicial del pedido
    expect(pedidoDb.estado).toBe('pendiente');

    // Verificamos que el stock se haya descontado correctamente
    const productoActualizado = await Product.findById(productId);
    expect(productoActualizado.stock).toBe(8); // 10 - 2

  });

  test('El cliente puede ver sus propios pedidos', async () => {
    const res = await request(app)
      .get('/api/orders/mios')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('El admin puede ver todos los pedidos', async () => {
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('El admin actualiza el estado de un pedido', async () => {
    const res = await request(app)
      .put(`/api/orders/${orderId}/estado`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estado: 'enviado' });

    expect(res.statusCode).toBeGreaterThanOrEqual(200);
    expect(res.statusCode).toBeLessThan(300);

    const pedidoDb = await Order.findById(orderId);
    expect(pedidoDb.estado).toBe('enviado');
  });
});
