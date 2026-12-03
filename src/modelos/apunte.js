const { DataTypes } = require('sequelize');
const db = require('../configuracion/db');
const Estudiante = require('./estudiante');

const Apunte = db.define('Apunte', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  titulo: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  contenido: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  asignaturaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  estudianteId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: Estudiante, key: 'id' },
  },
}, {
  tableName: 'apuntes',
  timestamps: false,
});

Apunte.belongsTo(Estudiante, { foreignKey: 'estudianteId', as: 'estudiante', onDelete: 'CASCADE' });
Estudiante.hasMany(Apunte, { foreignKey: 'estudianteId', as: 'apuntes', onDelete: 'CASCADE' });

module.exports = Apunte;
