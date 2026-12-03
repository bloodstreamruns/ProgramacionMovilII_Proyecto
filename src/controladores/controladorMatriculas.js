const { validationResult } = require('express-validator');
const Matricula = require('../modelos/matricula');

const alcance = (req, where = {}) => (
  req.user.rol === 'administrador' ? where : { ...where, estudiante_id: req.estudiante.id }
);
const validar = (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    res.status(400).json({ errores: errores.array() });
    return false;
  }
  return true;
};

const obtenerMatriculas = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const matriculas = await Matricula.findAll({ where: alcance(req) });
    return res.status(200).json(matriculas);
  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al obtener las matrículas',
      error: error.message,
    });
  }
};

const obtenerMatriculaPorId = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const { id } = req.query;
    const matricula = await Matricula.findOne({ where: alcance(req, { id }) });

    if (!matricula) {
      return res.status(404).json({
        mensaje: 'Matrícula no encontrada',
      });
    }

    return res.status(200).json(matricula);
  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al obtener la matrícula',
      error: error.message,
    });
  }
};

const crearMatricula = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const { estudiante_id, asignatura_id, periodo, estado } = req.body;
    const estudianteId = req.user.rol === 'estudiante'
      ? req.estudiante.id
      : estudiante_id;

    if (
      estudianteId == null ||
      asignatura_id == null ||
      !periodo
    ) {
      return res.status(400).json({
        mensaje: 'estudiante_id, asignatura_id y periodo son obligatorios',
      });
    }

    const nuevamatricula = await Matricula.create({
      estudiante_id: estudianteId,
      asignatura_id,
      periodo,
      ...(estado !== undefined && { estado }),
    });

    return res.status(201).json({
      mensaje: 'Matrícula creada correctamente',
      matricula: nuevamatricula,
    });
  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al crear la matrícula',
      error: error.message,
    });
  }
};

const actualizarMatricula = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const { id } = req.query;
    const { estudiante_id, asignatura_id, periodo, estado } = req.body;

    const matricula = await Matricula.findOne({ where: alcance(req, { id }) });

    if (!matricula) {
      return res.status(404).json({
        mensaje: 'Matricula no encontrada',
      });
    }

    await matricula.update({
      ...(estudiante_id !== undefined && { estudiante_id }),
      ...(asignatura_id !== undefined && { asignatura_id }),
      ...(periodo !== undefined && { periodo }),
      ...(estado !== undefined && { estado }),
    });

    return res.status(200).json({
      mensaje: 'Matricula actualizada correctamente',
      matricula,
    });
  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al actualizar la matricula',
      error: error.message,
    });
  }
};

const eliminarMatricula = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const { id } = req.query;
    const matricula = await Matricula.findOne({ where: alcance(req, { id }) });

    if (!matricula) {
      return res.status(404).json({
        mensaje: 'Matricula no encontrada',
      });
    }

    await matricula.destroy();

    return res.status(200).json({
      mensaje: 'Matricula eliminada correctamente',
    });
  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al eliminar la matricula',
      error: error.message,
    });
  }
};

module.exports = {
  obtenerMatriculas,
  obtenerMatriculaPorId,
  crearMatricula,
  actualizarMatricula,
  eliminarMatricula,
};