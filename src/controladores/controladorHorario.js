const { validationResult } = require('express-validator');
const Horario = require('../modelos/horario');

const alcance = (req, where = {}) => (
    req.user.rol === 'administrador' ? where : { ...where, estudianteId: req.estudiante.id }
);
const camposEditables = ['dias', 'horas', 'aulas', 'asignatura'];

const listarHorarioPorId = async (req, res) => {
    const { id } = req.params;
    try {
        const horario = await Horario.findOne({ where: alcance(req, { id }) });
        if (!horario) {
            return res.status(404).json({ mensaje: 'Horario no encontrado' });
        }
        res.status(200).json(horario);
    }
    catch (error) {
        console.error('Error al obtener el horario:', error);
        res.status(500).json({ mensaje: 'Error al obtener el horario' });
    }
};

const crearHorario = async (req, res) => {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
        return res.status(400).json({ errores: errores.array() });
    }
    try {
        const datos = Object.fromEntries(camposEditables
            .filter((campo) => req.body[campo] !== undefined)
            .map((campo) => [campo, req.body[campo]]));
        const nuevoHorario = await Horario.create({ ...datos, estudianteId: req.estudiante.id });
        res.status(201).json(nuevoHorario);
    }
    catch (error) {
        console.error('Error al crear el horario:', error);
        res.status(500).json({ mensaje: 'Error al crear el horario' });
    }   



};
const obtenerHorarios = async (req, res) => {
    try {
        const horarios = await Horario.findAll({
            where: alcance(req),
            order: [['id', 'DESC']],
        });
        res.status(200).json(horarios);
    } catch (error) {
        console.error('Error al obtener los horarios:', error);
        res.status(500).json({ mensaje: 'Error al obtener los horarios' });
    }
};

const actualizarHorario = async (req, res) => {
    const { id } = req.params;
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
        return res.status(400).json({ errores: errores.array() });
    }
    try {
        const horario = await Horario.findOne({ where: alcance(req, { id }) });
        if (!horario) {
            return res.status(404).json({ mensaje: 'Horario no encontrado' });
        }
        const datos = Object.fromEntries(camposEditables
            .filter((campo) => req.body[campo] !== undefined)
            .map((campo) => [campo, req.body[campo]]));
        await horario.update(datos);
        res.status(200).json(horario);
    }
    catch (error) {
        console.error('Error al actualizar el horario:', error);
        res.status(500).json({ mensaje: 'Error al actualizar el horario' });
    }
};

const eliminarHorario = async (req, res) => {
    const { id } = req.params;
    try {
        const horario = await Horario.findOne({ where: alcance(req, { id }) });
        if (!horario) {
            return res.status(404).json({ mensaje: 'Horario no encontrado' });
        }
        await horario.destroy();
        res.status(200).json({ mensaje: 'Horario eliminado correctamente' });
    }
    catch (error) {
        console.error('Error al eliminar el horario:', error);
        res.status(500).json({ mensaje: 'Error al eliminar el horario' });
    }


};

module.exports = {
    crearHorario,
    obtenerHorarios,
    listarHorarioPorId,
    actualizarHorario,
    eliminarHorario
};
