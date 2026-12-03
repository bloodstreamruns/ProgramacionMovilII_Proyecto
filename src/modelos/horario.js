const db = require('../configuracion/db');
const { DataTypes } = require('sequelize');
const Estudiante = require('./estudiante');

const horario = db.define('Horario', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  dias: {
    type: DataTypes.STRING(80),
    allowNull: false,
  },
  horas: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  aulas: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  asignatura: {
    type: DataTypes.STRING(10),
    allowNull: false,
  },
  estudianteId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: Estudiante, key: 'id' },
  },
}, {
  tableName: 'horarios',
  timestamps: false,
});

horario.belongsTo(Estudiante, { foreignKey: 'estudianteId', as: 'estudiante', onDelete: 'CASCADE' });
Estudiante.hasMany(horario, { foreignKey: 'estudianteId', as: 'horarios', onDelete: 'CASCADE' });

module.exports = horario;