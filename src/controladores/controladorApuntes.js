const Apunte = require('../modelos/apunte');
const db = require('../configuracion/db');
const { validationResult } = require('express-validator');

const alcance = (req, where = {}) => (
  req.user.rol === 'administrador' ? where : { ...where, estudianteId: req.estudiante.id }
);
const camposEditables = ['titulo', 'contenido', 'fecha', 'asignaturaId'];

const listarApuntes = async (req, res) => {
  try {
    const apuntes = await db.transaction((transaction) => Apunte.findAll({
      where: alcance(req, req.query.asignaturaId
        ? { asignaturaId: req.query.asignaturaId }
        : {}),
      order: [['fecha', 'DESC']],
      transaction,
    }));

    return res.status(200).json(apuntes);
  } catch (error) {
    console.error('Error al consultar los apuntes:', error);
    return res.status(500).json({ mensaje: 'Error al consultar los apuntes' });
  }
};

const obtenerApuntePorId = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ errores: errores.array() });
  }

  try {
    const apunte = await db.transaction((transaction) => Apunte.findOne({
      where: alcance(req, { id: req.query.id }),
      transaction,
    }));

    if (!apunte) {
      return res.status(404).json({ mensaje: 'Apunte no encontrado' });
    }

    return res.status(200).json(apunte);
  } catch (error) {
    console.error('Error al consultar el apunte:', error);
    return res.status(500).json({ mensaje: 'Error al consultar el apunte' });
  }
};

const crearApunte = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ errores: errores.array() });
  }

  const datos = Object.fromEntries(camposEditables
    .filter((campo) => req.body[campo] !== undefined)
    .map((campo) => [campo, req.body[campo]]));

  try {
    const nuevoApunte = await db.transaction((transaction) => Apunte.create(
      { ...datos, estudianteId: req.estudiante.id },
      { transaction }
    ));

    return res.status(201).json({
      mensaje: 'Apunte creado correctamente',
      apunte: nuevoApunte,
    });
  } catch (error) {
    console.error('Error al crear el apunte:', error);
    return res.status(500).json({ mensaje: 'Error al crear el apunte' });
  }
};

const actualizarApunte = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ errores: errores.array() });
  }

  const datos = Object.fromEntries(camposEditables
    .filter((campo) => req.body[campo] !== undefined)
    .map((campo) => [campo, req.body[campo]]));

  try {
    const apunte = await db.transaction(async (transaction) => {
      const existente = await Apunte.findOne({
        where: alcance(req, { id: req.query.id }),
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!existente) return null;

      await existente.update(datos, { transaction });
      return existente;
    });

    if (!apunte) {
      return res.status(404).json({ mensaje: 'Apunte no encontrado' });
    }

    return res.status(200).json({
      mensaje: 'Apunte actualizado correctamente',
      apunte,
    });
  } catch (error) {
    console.error('Error al actualizar el apunte:', error);
    return res.status(500).json({ mensaje: 'Error al actualizar el apunte' });
  }
};

const eliminarApunte = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ errores: errores.array() });
  }

  try {
    const eliminado = await db.transaction(async (transaction) => {
      const apunte = await Apunte.findOne({
        where: alcance(req, { id: req.query.id }),
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!apunte) return false;

      await apunte.destroy({ transaction });
      return true;
    });

    if (!eliminado) {
      return res.status(404).json({ mensaje: 'Apunte no encontrado' });
    }

    return res.status(200).json({ mensaje: 'Apunte eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar el apunte:', error);
    return res.status(500).json({ mensaje: 'Error al eliminar el apunte' });
  }
};

module.exports = {
  listarApuntes,
  obtenerApuntePorId,
  crearApunte,
  actualizarApunte,
  eliminarApunte,
};
