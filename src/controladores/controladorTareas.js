const { validationResult } = require('express-validator');
const db = require('../configuracion/db');
const Tareas = require('../modelos/tareas');

const alcance = (req, where = {}) => (
    req.user.rol === 'administrador' ? where : { ...where, estudianteId: req.estudiante.id }
);
const camposEditables = ['fechaEntrega', 'prioridad', 'descripcion', 'estado'];

const listarTareasPorId = async (req, res) => {
    const { id } = req.params;
    try {
        const tarea = await db.transaction((transaction) => Tareas.findOne({
            where: alcance(req, { id }),
            transaction,
        }));
        if (!tarea) {
            return res.status(404).json({ mensaje: 'Tarea no encontrada' });
        }   
        res.status(200).json(tarea);
    }
    catch (error) {
        console.error('Error al obtener la tarea:', error);
        res.status(500).json({ mensaje: 'Error al obtener la tarea' });
    }
};

const obtenerTareas = async (req, res) => {
    try {
        const tareas = await db.transaction((transaction) => Tareas.findAll({
            where: alcance(req),
            order: [['fechaEntrega', 'ASC']],
            transaction,
        }));
        res.status(200).json(tareas);
    } catch (error) {
        console.error('Error al obtener las tareas:', error);
        res.status(500).json({ mensaje: 'Error al obtener las tareas' });
    }
};

const crearTarea = async (req, res) => {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
        return res.status(400).json({ errores: errores.array() });
    }
    try {
        const datos = Object.fromEntries(camposEditables
            .filter((campo) => req.body[campo] !== undefined)
            .map((campo) => [campo, req.body[campo]]));
        const tareaGuardada = await db.transaction((transaction) => Tareas.create(
            { ...datos, estudianteId: req.estudiante.id },
            { transaction }
        ));
        res.status(201).json(tareaGuardada);
    }
    catch (error) {
        console.error('Error al crear la tarea:', error);
        res.status(500).json({ mensaje: 'Error al crear la tarea' });
    }



};

const actualizarTarea = async (req, res) => {
    const { id } = req.params;
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
        return res.status(400).json({ errores: errores.array() });
    }
    try {
        const tarea = await db.transaction(async (transaction) => {
            const tareaEncontrada = await Tareas.findOne({
                where: alcance(req, { id }),
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!tareaEncontrada) return null;

            const datos = Object.fromEntries(camposEditables
                .filter((campo) => req.body[campo] !== undefined)
                .map((campo) => [campo, req.body[campo]]));
            await tareaEncontrada.update(datos, { transaction });
            return tareaEncontrada;
        });
        if (!tarea) {
            return res.status(404).json({ mensaje: 'Tarea no encontrada' });
        }
        res.status(200).json(tarea);
    }
    catch (error) {
        console.error('Error al actualizar la tarea:', error);
        res.status(500).json({ mensaje: 'Error al actualizar la tarea' });
    }
};

const eliminarTarea = async (req, res) => {
    const { id } = req.params;
    try {
        const eliminada = await db.transaction(async (transaction) => {
            const tarea = await Tareas.findOne({
                where: alcance(req, { id }),
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!tarea) return false;
            await tarea.destroy({ transaction });
            return true;
        });
        if (!eliminada) {
            return res.status(404).json({ mensaje: 'Tarea no encontrada' });
        }
        res.status(200).json({ mensaje: 'Tarea eliminada correctamente' });
    }
    catch (error) {
        console.error('Error al eliminar la tarea:', error);
        res.status(500).json({ mensaje: 'Error al eliminar la tarea' });
    }   

};

module.exports = {
    crearTarea,
    obtenerTareas,
    listarTareasPorId,
    actualizarTarea,
    eliminarTarea
};