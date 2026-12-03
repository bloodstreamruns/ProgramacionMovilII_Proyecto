const { validationResult } = require('express-validator');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const db = require('../configuracion/db');
const Estudiante = require('../modelos/estudiante');
const Carrera = require('../modelos/carreras');
const Usuario = require('../modelos/usuario');
const { uploadImagen } = require('../configuracion/archivos');

const DIRECTORIO_IMAGENES = path.join(__dirname, '../../public/img');

const incluir = [
  { model: Carrera, as: 'carrera', attributes: ['id', 'codigo', 'nombre'] },
  {
    model: Usuario,
    as: 'usuario',
    attributes: ['id', 'nombre', 'correoElectronico', 'rol', 'estado'],
  },
];

const borrarImagen = (nombre) => {
  if (!nombre) return;
  const ruta = path.join(DIRECTORIO_IMAGENES, path.basename(nombre));
  fs.promises.unlink(ruta).catch((error) => {
    if (error.code !== 'ENOENT') {
      console.error('Error al eliminar la imagen:', error);
    }
  });
};

const listarEstudiantes = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { carreraId, estado } = req.query;
  const where = {};
  if (carreraId) where.carreraId = carreraId;
  if (estado !== undefined) where.estado = ['true', '1'].includes(estado);

  try {
    const estudiantes = await Estudiante.findAll({
      where,
      include: incluir,
      order: [['primerApellido', 'ASC'], ['primerNombre', 'ASC']],
    });
    res.json(estudiantes);
  } catch (error) {
    console.error('Error al listar los estudiantes:', error);
    res.status(500).json({ error: 'Error al listar los estudiantes' });
  }
};

const obtenerEstudiantePorId = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;
  try {
    const estudiante = await Estudiante.findByPk(id, { include: incluir });
    if (!estudiante) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }
    res.json(estudiante);
  } catch (error) {
    console.error('Error al obtener el estudiante por ID:', error);
    res.status(500).json({ error: 'Error al obtener el estudiante por ID' });
  }
};

const obtenerMiPerfil = async (req, res) => {
  try {
    const estudiante = await Estudiante.findByPk(req.estudiante.id, { include: incluir });
    res.json(estudiante);
  } catch (error) {
    console.error('Error al obtener el perfil estudiantil:', error);
    res.status(500).json({ error: 'Error al obtener el perfil estudiantil' });
  }
};

const actualizarMiPerfil = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const segundoNombre = req.body.segundoNombre?.trim() || null;
  const segundoApellido = req.body.segundoApellido?.trim() || null;
  const nombre = [
    req.body.primerNombre.trim(),
    segundoNombre,
    req.body.primerApellido.trim(),
    segundoApellido,
  ].filter(Boolean).join(' ');

  if (nombre.length > 100) {
    return res.status(400).json({ error: 'El nombre completo no puede superar 100 caracteres' });
  }

  try {
    const estudianteActualizado = await db.transaction(async (transaction) => {
      const usuario = await Usuario.findByPk(req.user.id, { transaction });
      if (!usuario) {
        const error = new Error('No se encontró el usuario autenticado');
        error.status = 404;
        throw error;
      }

      const nombreEnUso = await Usuario.findOne({
        where: {
          nombre,
          id: { [Op.ne]: usuario.id },
        },
        transaction,
      });
      if (nombreEnUso) {
        const error = new Error('El nombre completo ya está asociado a otra cuenta');
        error.status = 409;
        throw error;
      }

      await req.estudiante.update({
        primerNombre: req.body.primerNombre.trim(),
        segundoNombre,
        primerApellido: req.body.primerApellido.trim(),
        segundoApellido,
      }, { transaction });
      await usuario.update({ nombre }, { transaction });

      return Estudiante.findByPk(req.estudiante.id, { include: incluir, transaction });
    });

    return res.json(estudianteActualizado);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'El nombre completo ya está asociado a otra cuenta' });
    }
    console.error('Error al actualizar el perfil estudiantil:', error);
    return res.status(500).json({ error: 'No se pudo actualizar el perfil estudiantil' });
  }
};

const obtenerEstudiantePorIdentidad = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { identidad } = req.query;
  try {
    const estudiante = await Estudiante.findOne({ where: { identidad }, include: incluir });
    if (!estudiante) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }
    res.json(estudiante);
  } catch (error) {
    console.error('Error al obtener el estudiante por identidad:', error);
    res.status(500).json({ error: 'Error al obtener el estudiante por identidad' });
  }
};

const crearEstudiante = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    identidad, cuenta, primerNombre, segundoNombre = null, primerApellido,
    segundoApellido = null, correoElectronico, estado = true, carreraId,
    usuarioId = null,
  } = req.body;

  try {
    const nuevo = await Estudiante.create({
      identidad, cuenta, primerNombre, segundoNombre, primerApellido,
      segundoApellido, correoElectronico, estado, carreraId, usuarioId,
    });
    const creado = await Estudiante.findByPk(nuevo.id, { include: incluir });
    res.status(201).json(creado);
  } catch (error) {
    console.error('Error al crear el estudiante:', error);
    res.status(500).json({ error: 'Error al crear el estudiante' });
  }
};

const actualizarEstudiante = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;
  const {
    identidad, cuenta, primerNombre, segundoNombre = null, primerApellido,
    segundoApellido = null, correoElectronico, estado, carreraId, usuarioId,
  } = req.body;

  try {
    const estudiante = await Estudiante.findByPk(id);
    if (!estudiante) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }

    const datos = {
      identidad, cuenta, primerNombre, segundoNombre, primerApellido,
      segundoApellido, correoElectronico, estado, carreraId,
    };
    if (usuarioId !== undefined) datos.usuarioId = usuarioId;

    await estudiante.update(datos);
    const actualizado = await Estudiante.findByPk(id, { include: incluir });
    res.json(actualizado);
  } catch (error) {
    console.error('Error al actualizar el estudiante:', error);
    res.status(500).json({ error: 'Error al actualizar el estudiante' });
  }
};

const eliminarEstudiante = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;
  try {
    const estudiante = await Estudiante.findByPk(id);
    if (!estudiante) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }

    const { imagen } = estudiante;
    await estudiante.destroy();
    borrarImagen(imagen);
    res.json({ message: 'Estudiante eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar el estudiante:', error);
    res.status(500).json({ error: 'Error al eliminar el estudiante' });
  }
};

const validarImagenEstudiante = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  uploadImagen.single('imagen')(req, res, (err) => {
    if (err) {
      const mensaje = err.code === 'LIMIT_FILE_SIZE'
        ? 'La imagen supera el tamaño máximo de 5 MB'
        : err.message;
      return res.status(400).json({ error: mensaje });
    }
    next();
  });
};

const actualizarImagenEstudiante = async (req, res) => {
  const { id } = req.query;
  const imagenNueva = req.file ? req.file.filename : null;

  try {
    const estudiante = await Estudiante.findByPk(id);
    if (!estudiante) {
      borrarImagen(imagenNueva);
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }
    if (!imagenNueva) {
      return res.status(400).json({ error: 'Debe enviar una imagen en el campo "imagen"' });
    }

    const imagenAnterior = estudiante.imagen;
    await estudiante.update({ imagen: imagenNueva });
    borrarImagen(imagenAnterior);

    res.json({ message: 'Imagen del estudiante actualizada correctamente', estudiante });
  } catch (error) {
    borrarImagen(imagenNueva);
    console.error('Error al actualizar la imagen del estudiante:', error);
    res.status(500).json({ error: 'Error al actualizar la imagen del estudiante' });
  }
};

const actualizarMiImagenEstudiante = async (req, res) => {
  const imagenNueva = req.file ? req.file.filename : null;
  if (!imagenNueva) {
    return res.status(400).json({ error: 'Debe enviar una imagen en el campo "imagen"' });
  }

  try {
    const estudiante = req.estudiante;
    const imagenAnterior = estudiante.imagen;
    await estudiante.update({ imagen: imagenNueva });
    borrarImagen(imagenAnterior);
    res.json({ message: 'Imagen del perfil actualizada correctamente', estudiante });
  } catch (error) {
    borrarImagen(imagenNueva);
    console.error('Error al actualizar la imagen del perfil:', error);
    res.status(500).json({ error: 'Error al actualizar la imagen del perfil' });
  }
};

module.exports = {
  listarEstudiantes,
  obtenerEstudiantePorId,
  obtenerMiPerfil,
  actualizarMiPerfil,
  obtenerEstudiantePorIdentidad,
  crearEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
  validarImagenEstudiante,
  actualizarImagenEstudiante,
  actualizarMiImagenEstudiante,
};