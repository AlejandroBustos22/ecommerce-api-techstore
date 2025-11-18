const mongoose = require('mongoose');

const uri = process.env.MONGO_URI;

mongoose
  .connect(uri)
  .then(() => console.log('MongoDB conectado correctamente'))
  .catch((err) => console.error('Error al conectar Mongo:', err));
