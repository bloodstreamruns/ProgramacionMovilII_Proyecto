const { validationResult } = require('express-validator');
const Calificacion = require('../modelos/calificacion');
const Asignatura = require('../modelos/asignatura');
const Periodo = require('../modelos/periodo');
const Matricula = require('../modelos/matricula');

const incluir = [
  { model: Asignatura, as: 'asignatura', attributes: ['id', 'codigo', 'nombre'] },
  { model: Periodo, as: 'periodo', attributes: ['id', 'periodoquecursa', 'año'] }
];

const alcance = (req, where = {}) => (
  req.user.rol === 'administrador' ? where : { ...where, estudianteId: req.estudiante.id }
);
const camposEditables = [
  'nombre', 'tipo', 'nota', 'notaMaxima', 'fecha', 'observacion', 'asignaturaId', 'periodoId',
];

const validarMatricula = async (estudianteId, asignaturaId, periodoId) => (
  Matricula.findOne({
    where: {
      estudiante_id: estudianteId,
      asignatura_id: asignaturaId,
      periodo: periodoId,
    },
  })
);

const validar = (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    res.status(400).json({ errores: errores.array() });
    return false;
  }
  return true;
};

const listar = async (req, res) => {
  if (!validar(req, res)) return;
  const where = {};
  if (req.user.rol !== 'administrador') where.estudianteId = req.estudiante.id;
  if (req.query.asignaturaId) where.asignaturaId = req.query.asignaturaId;
  if (req.query.periodoId) where.periodoId = req.query.periodoId;
  if (req.query.tipo) where.tipo = req.query.tipo;
  try {
    const datos = await Calificacion.findAll({ where, include: incluir, order: [['fecha', 'DESC'], ['id', 'DESC']] });
    res.json(datos);
  } catch (e) {
    console.error(e); res.status(500).json({ mensaje: 'No se pudieron obtener las calificaciones' });
  }
};

const obtener = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const dato = await Calificacion.findOne({
      where: alcance(req, { id: req.params.id }),
      include: incluir,
    });
    if (!dato) return res.status(404).json({ mensaje: 'Calificación no encontrada' });
    res.json(dato);
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'Error al obtener la calificación' }); }
};

const guardar = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    if (Number(req.body.nota) > Number(req.body.notaMaxima || 100))
      return res.status(400).json({ mensaje: 'La nota no puede superar la nota máxima' });
    if (!await validarMatricula(req.estudiante.id, req.body.asignaturaId, req.body.periodoId)) {
      return res.status(403).json({ mensaje: 'El estudiante no está matriculado en esa asignatura y período' });
    }
    const datos = Object.fromEntries(camposEditables
      .filter((campo) => req.body[campo] !== undefined)
      .map((campo) => [campo, req.body[campo]]));
    const dato = await Calificacion.create({ ...datos, estudianteId: req.estudiante.id });
    res.status(201).json(await Calificacion.findByPk(dato.id, { include: incluir }));
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo registrar la calificación' }); }
};

const actualizar = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const dato = await Calificacion.findOne({ where: alcance(req, { id: req.params.id }) });
    if (!dato) return res.status(404).json({ mensaje: 'Calificación no encontrada' });
    const nota = req.body.nota ?? dato.nota;
    const max = req.body.notaMaxima ?? dato.notaMaxima;
    if (Number(nota) > Number(max)) return res.status(400).json({ mensaje: 'La nota no puede superar la nota máxima' });
    const asignaturaId = req.body.asignaturaId ?? dato.asignaturaId;
    const periodoId = req.body.periodoId ?? dato.periodoId;
    if (!await validarMatricula(dato.estudianteId, asignaturaId, periodoId)) {
      return res.status(403).json({ mensaje: 'El estudiante no está matriculado en esa asignatura y período' });
    }
    const datos = Object.fromEntries(camposEditables
      .filter((campo) => req.body[campo] !== undefined)
      .map((campo) => [campo, req.body[campo]]));
    await dato.update(datos);
    res.json(await Calificacion.findByPk(dato.id, { include: incluir }));
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo actualizar la calificación' }); }
};

const eliminar = async (req, res) => {
  try {
    const dato = await Calificacion.findOne({ where: alcance(req, { id: req.params.id }) });
    if (!dato) return res.status(404).json({ mensaje: 'Calificación no encontrada' });
    await dato.destroy();
    res.json({ mensaje: 'Calificación eliminada correctamente' });
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo eliminar la calificación' }); }
};

module.exports = { listar, obtener, guardar, actualizar, eliminar };
