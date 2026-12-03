const db = require('../configuracion/db.js');
const {DataTypes} = require('sequelize');
const Estudiante = require('./estudiante');
const Asignatura = require('./asignatura');
const Periodo = require('./periodo');

const ESTADOS = ['pendiente', 'encurso', 'aprobada', 'reprobada'];

const matricula = db.define('matricula', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    estudiante_id:{
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: Estudiante, key: 'id' },
    },
    asignatura_id:{
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: Asignatura, key: 'id' },
    },
    periodo:{
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: Periodo, key: 'id' },
    },
    estado:{
        type: DataTypes.ENUM(...ESTADOS),
        allowNull: false,
        defaultValue: 'pendiente'
    },
    },{
        tableName: 'matriculas',
        timestamps: false,
    });

matricula.ESTADOS = ESTADOS;
matricula.belongsTo(Estudiante, { foreignKey: 'estudiante_id', as: 'estudiante' });
matricula.belongsTo(Asignatura, { foreignKey: 'asignatura_id', as: 'asignatura' });
matricula.belongsTo(Periodo, { foreignKey: 'periodo', as: 'periodoAcademico' });

module.exports = matricula;