const { HOST_DB, USUARIO_DB, CONTRASENA_DB, NOMBRE_DB, PORT_DB } = process.env;
const sequelize = require('sequelize');

const db = new sequelize(NOMBRE_DB, USUARIO_DB, CONTRASENA_DB, {
  host: HOST_DB,
  port: PORT_DB,
  dialect: 'mysql',
  logging: true, // Desactivar el registro de consultas SQL
});

db.ready = db.authenticate()
  .then(() => {
    console.log('Conexión a la base de datos establecida correctamente.');
    return db.sync();
  })
  .then(() => {
    console.log('Modelos disponibles en la base de datos.');
  });

module.exports = db;