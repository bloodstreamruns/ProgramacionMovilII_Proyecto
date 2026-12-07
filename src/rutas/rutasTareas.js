 const {Router} = require('express');
 const controladorTareas = require('../controladores/controladorTareas');
 const { body } = require('express-validator');
 const { exigirEstudiante } = require('../utilerias/estudianteAutenticado');
    const router = Router();

const FORMATO_FECHA = { format: 'YYYY-MM-DD', strictMode: true };

 const validacionesTarea = [
     body('fechaEntrega').notEmpty().withMessage('El campo fechaEntrega es obligatorio')
         .isDate(FORMATO_FECHA).withMessage('El campo fechaEntrega debe ser una fecha válida'),
     body('prioridad').notEmpty().withMessage('El campo prioridad es obligatorio')
         .isIn(['Alta', 'Media', 'Baja']).withMessage('La prioridad debe ser Alta, Media o Baja'),
     body('descripcion').isString().withMessage('El campo descripcion debe ser texto')
         .bail().trim().notEmpty().withMessage('El campo descripcion es obligatorio')
         .isLength({ max: 255 }).withMessage('La descripción no debe superar 255 caracteres'),
     body('estado').optional()
         .isIn(['Pendiente', 'En progreso', 'Completada'])
         .withMessage('El estado debe ser Pendiente, En progreso o Completada'),
 ];

/**
 * @swagger
 * tags:
 *   name: Tareas
 *   description: Creación y seguimiento de tareas académicas
 */

/**
 * @swagger
 * /api/tareas/tareas:
 *   post:
 *     summary: Crear una tarea
 *     tags: [Tareas]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TareaEntrada'
 *     responses:
 *       201:
 *         description: Tarea creada
 *       400:
 *         description: Datos inválidos
 */
router.post('/tareas', validacionesTarea, exigirEstudiante, controladorTareas.crearTarea);

/**
 * @swagger
 * /api/tareas/tareas:
 *   get:
 *     summary: Listar tareas
 *     tags: [Tareas]
 *     responses:
 *       200:
 *         description: Lista de tareas
 */
router.get('/tareas', controladorTareas.obtenerTareas);

/**
 * @swagger
 * /api/tareas/tareas/{id}:
 *   get:
 *     summary: Obtener una tarea por ID
 *     tags: [Tareas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Tarea encontrada
 *       404:
 *         description: Tarea no encontrada
 */
router.get('/tareas/:id', controladorTareas.listarTareasPorId);

/**
 * @swagger
 * /api/tareas/tareas/{id}:
 *   put:
 *     summary: Actualizar una tarea
 *     tags: [Tareas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TareaEntrada'
 *     responses:
 *       200:
 *         description: Tarea actualizada
 *       404:
 *         description: Tarea no encontrada
 */
router.put('/tareas/:id', validacionesTarea, controladorTareas.actualizarTarea);

/**
 * @swagger
 * /api/tareas/tareas/{id}:
 *   delete:
 *     summary: Eliminar una tarea
 *     tags: [Tareas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Tarea eliminada
 *       404:
 *         description: Tarea no encontrada
 */
router.delete('/tareas/:id', controladorTareas.eliminarTarea);

/**
 * @swagger
 * components:
 *   schemas:
 *     TareaEntrada:
 *       type: object
 *       required: [fechaEntrega, prioridad, descripcion]
 *       properties:
 *         fechaEntrega:
 *           type: string
 *           format: date-time
 *         prioridad:
 *           type: string
 *         descripcion:
 *           type: string
 *         estado:
 *           type: string
 *           description: Estado de la tarea. Si se omite al crear, se asigna Pendiente.
 *           example: Pendiente
 *         estudianteId:
 *           type: integer
 *           readOnly: true
 *           description: Lo asigna el JWT; los registros históricos pueden ser null
 */
module.exports = router;