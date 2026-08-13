const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { connectDb } = require('./config/db');

// Importar rutas
const authRouter = require('./routes/auth');
const { router: ubicacionesRouter } = require('./routes/ubicaciones');
const categoriasRouter = require('./routes/categorias');
const modelosRouter = require('./routes/modelos');
const repuestosRouter = require('./routes/repuestos');
const reportesRouter = require('./routes/reportes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Conectar e inicializar la base de datos PostgreSQL
connectDb();

// Rutas de la API
app.use('/api/auth', authRouter);
app.use('/api/ubicaciones', ubicacionesRouter);
app.use('/api/categorias', categoriasRouter);
app.use('/api/modelos', modelosRouter);
app.use('/api/repuestos', repuestosRouter);
app.use('/api/reportes', reportesRouter);

// Ruta de estado general
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    system: 'Datasystems Stock Management API',
    version: '1.0.0',
    timestamp: new Date()
  });
});

// Lanzar servidor
app.listen(PORT, () => {
  console.log(`Servidor de API corriendo en el puerto ${PORT}`);
});
