require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const path = require('path');
const cors = require('cors');
const rutas = require('./index');
const db = require('./configuracion/db');
const { passport } = require('./configuracion/passport');
const swaggerSetup = require('./configuracion/swaggers');

const app = express();
const port = process.env.PORT || 3001;
const origenesPermitidos = new Set(
  (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.use(morgan('common'));
app.use((req, res, next) => {
  const origin = req.get('Origin');
  const origenLocalExpo = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
  const origenPermitido = origin
    && (origenLocalExpo || origenesPermitidos.has(origin));

  if (origenPermitido) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(origenPermitido ? 204 : 403);
  }

  return next();
});
app.use(express.json());
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(passport.initialize());
app.use('/api/imagenes', express.static(path.join(__dirname, '../public/img')));
app.use('/api', rutas);
swaggerSetup(app);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor' });
});

db.ready.then(() => {
  app.listen(port, () => {
    console.log(`El servidor está corriendo en http://localhost:${port}`);
  });
}).catch(async (error) => {
  console.error('No se pudo iniciar el servidor por un error de base de datos:', error);
  try {
    await db.close();
  } catch (closeError) {
    console.error('No se pudo cerrar la conexión de base de datos:', closeError);
  }
  process.exitCode = 1;
});