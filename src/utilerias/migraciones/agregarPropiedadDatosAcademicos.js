require('dotenv').config();

const db = require('../../configuracion/db');
const { DataTypes, QueryTypes } = require('sequelize');

const tablas = ['tareas', 'calificaciones', 'horarios', 'evaluaciones'];
const anchosHorario = {
  dias: 80,
  horas: 20,
  aulas: 100,
  asignatura: 15,
};

async function migrarTabla(tabla) {
  const queryInterface = db.getQueryInterface();
  const columnas = await queryInterface.describeTable(tabla);

  if (tabla === 'horarios') {
    for (const [campo, ancho] of Object.entries(anchosHorario)) {
      const actual = Number(String(columnas[campo]?.type).match(/\((\d+)\)/)?.[1]);
      if (Number.isFinite(actual) && actual < ancho) {
        await queryInterface.changeColumn(tabla, campo, {
          type: DataTypes.STRING(ancho),
          allowNull: columnas[campo].allowNull,
        });
        console.log(`Longitud de ${tabla}.${campo} ampliada a ${ancho}.`);
      }
    }
  }

  if (!columnas.estudianteId) {
    await queryInterface.addColumn(tabla, 'estudianteId', {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'estudiantes', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    console.log(`Columna estudianteId agregada a ${tabla}.`);
  }

  const indices = await queryInterface.showIndex(tabla);
  if (!indices.some((indice) => indice.fields.some((campo) => campo.attribute === 'estudianteId'))) {
    await queryInterface.addIndex(tabla, ['estudianteId'], {
      name: `idx_${tabla}_estudianteId`,
    });
  }

  const clavesForaneas = await db.query(
    `SELECT CONSTRAINT_NAME
     FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = :tabla
       AND COLUMN_NAME = 'estudianteId'
       AND REFERENCED_TABLE_NAME = 'estudiantes'
       AND REFERENCED_COLUMN_NAME = 'id'`,
    { replacements: { tabla }, type: QueryTypes.SELECT },
  );

  if (clavesForaneas.length === 0) {
    await queryInterface.addConstraint(tabla, {
      fields: ['estudianteId'],
      type: 'foreign key',
      name: `fk_${tabla}_estudianteId_estudiantes`,
      references: { table: 'estudiantes', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  }
}

async function main() {
  try {
    await db.ready;
    for (const tabla of tablas) {
      await migrarTabla(tabla);
    }
    console.log('Migración completada. Los registros históricos permanecen sin propietario.');
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error('No se pudo completar la migración de datos académicos:', error);
  process.exitCode = 1;
});
