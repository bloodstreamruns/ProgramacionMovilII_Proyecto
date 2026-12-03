const db = require('../configuracion/db');
const { DataTypes } = require('sequelize');
const Estudiante = require('./estudiante');

const Tareas = db.define('Tareas', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  fechaEntrega: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  prioridad: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'Pendiente',
  },
  estudianteId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: Estudiante, key: 'id' },
  },
}, {
  tableName: 'tareas',
  timestamps: false,
});

Tareas.belongsTo(Estudiante, { foreignKey: 'estudianteId', as: 'estudiante', onDelete: 'CASCADE' });
Estudiante.hasMany(Tareas, { foreignKey: 'estudianteId', as: 'tareas', onDelete: 'CASCADE' });

module.exports = Tareas;