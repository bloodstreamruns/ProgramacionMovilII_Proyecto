const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const Evaluacion = require('../modelos/evaluacion');
const Asignatura = require('../modelos/asignatura');
const Periodo = require('../modelos/periodo');
const Matricula = require('../modelos/matricula');

const incluir = [
  { model: Asignatura, as: 'asignatura', attributes: ['id', 'codigo', 'nombre'] },
  { model: Periodo, as: 'periodo', attributes: ['id', 'periodoquecursa', 'año'] }
];
const validar = (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) { res.status(400).json({ errores: errores.array() }); return false; }
  return true;
};

const tieneAcceso = async (req, dato) => {
  if (req.user.rol === 'administrador') return true;
  if (Number(dato.estudianteId) === Number(req.estudiante.id)) return true;
  return Boolean(await Matricula.findOne({
    where: {
      estudiante_id: req.estudiante.id,
      asignatura_id: dato.asignaturaId,
      periodo: dato.periodoId,
    },
  }));
};

const validarMatricula = async (estudianteId, asignaturaId, periodoId) => (
  Matricula.findOne({
    where: {
      estudiante_id: estudianteId,
      asignatura_id: asignaturaId,
      periodo: periodoId,
    },
  })
);

const listar = async (req, res) => {
  if (!validar(req, res)) return;
  const where = {};
  for (const campo of ['asignaturaId', 'periodoId', 'tipo', 'estado']) if (req.query[campo]) where[campo] = req.query[campo];
  try {
    if (req.user.rol !== 'administrador') {
      const matriculas = await Matricula.findAll({
        where: { estudiante_id: req.estudiante.id },
        attributes: ['asignatura_id', 'periodo'],
      });
      const pares = matriculas.map(({ asignatura_id, periodo }) => ({
        asignaturaId: asignatura_id,
        periodoId: periodo,
      }));
      where[Op.and] = [{
        [Op.or]: [
          { estudianteId: req.estudiante.id },
          ...pares,
        ],
      }];
    }
    const datos = await Evaluacion.findAll({ where, include: incluir, order: [['fecha', 'ASC']] });
    res.json(datos);
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudieron obtener las evaluaciones' }); }
};
const obtener = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const dato = await Evaluacion.findByPk(req.params.id, { include: incluir });
    if (!dato || !await tieneAcceso(req, dato)) return res.status(404).json({ mensaje: 'Evaluación no encontrada' });
    res.json(dato);
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'Error al obtener la evaluación' }); }
};
const guardar = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const estudianteId = req.user.rol === 'estudiante' ? req.estudiante.id : null;
    if (
      estudianteId
      && !await validarMatricula(estudianteId, req.body.asignaturaId, req.body.periodoId)
    ) {
      return res.status(403).json({
        mensaje: 'Matricula primero la asignatura en el período seleccionado para registrar tu evaluación',
      });
    }
    const dato = await Evaluacion.create({ ...req.body, estudianteId });
    res.status(201).json(await Evaluacion.findByPk(dato.id, { include: incluir }));
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo guardar la evaluación' }); }
};
const actualizar = async (req, res) => {
  if (!validar(req, res)) return;
  try {
    const where = req.user.rol === 'administrador'
      ? { id: req.params.id }
      : { id: req.params.id, estudianteId: req.estudiante.id };
    const dato = await Evaluacion.findOne({ where });
    if (!dato) return res.status(404).json({ mensaje: 'Evaluación no encontrada' });
    const asignaturaId = req.body.asignaturaId ?? dato.asignaturaId;
    const periodoId = req.body.periodoId ?? dato.periodoId;
    if (
      req.user.rol === 'estudiante'
      && !await validarMatricula(req.estudiante.id, asignaturaId, periodoId)
    ) {
      return res.status(403).json({
        mensaje: 'Matricula primero la asignatura en el período seleccionado para actualizar tu evaluación',
      });
    }
    await dato.update(req.body);
    res.json(await Evaluacion.findByPk(dato.id, { include: incluir }));
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo actualizar la evaluación' }); }
};
const eliminar = async (req, res) => {
  try {
    const where = req.user.rol === 'administrador'
      ? { id: req.params.id }
      : { id: req.params.id, estudianteId: req.estudiante.id };
    const dato = await Evaluacion.findOne({ where });
    if (!dato) return res.status(404).json({ mensaje: 'Evaluación no encontrada' });
    await dato.destroy();
    res.json({ mensaje: 'Evaluación eliminada correctamente' });
  } catch (e) { console.error(e); res.status(500).json({ mensaje: 'No se pudo eliminar la evaluación' }); }
};
module.exports = { listar, obtener, guardar, actualizar, eliminar };
