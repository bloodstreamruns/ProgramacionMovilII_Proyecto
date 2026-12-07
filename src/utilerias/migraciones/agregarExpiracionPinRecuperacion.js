require('dotenv').config();

const db = require('../../configuracion/db');
const { DataTypes } = require('sequelize');

async function main() {
  try {
    await db.ready;
    const queryInterface = db.getQueryInterface();
    const columnas = await queryInterface.describeTable('usuarios');

    if (!columnas.pinAutenticacion) {
      await queryInterface.addColumn('usuarios', 'pinAutenticacion', {
        type: DataTypes.STRING(255),
        allowNull: true,
      });
    }

    if (!columnas.pinAutenticacionExpira) {
      await queryInterface.addColumn('usuarios', 'pinAutenticacionExpira', {
        type: DataTypes.DATE,
        allowNull: true,
      });
    }

    console.log('La tabla usuarios está lista para códigos de recuperación con vencimiento.');
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error('No se pudo preparar la tabla usuarios para recuperación:', error);
  process.exitCode = 1;
});
