    const {Router} = require('express');
    const controladorHorario = require('../controladores/controladorHorario');
    const { body } = require('express-validator');
    const { exigirEstudiante } = require('../utilerias/estudianteAutenticado');
    const router = Router();

    const validacionesHorario = [
        body('dias').isString().withMessage('El campo dias debe ser texto')
            .bail().trim().notEmpty().withMessage('El campo dias es obligatorio')
            .isLength({ max: 80 }).withMessage('El campo dias no debe superar 80 caracteres'),
        body('horas').isString().withMessage('El campo horas debe ser texto')
            .bail().trim().notEmpty().withMessage('El campo horas es obligatorio')
            .isLength({ max: 20 }).withMessage('El campo horas no debe superar 20 caracteres'),
        body('aulas').isString().withMessage('El campo aulas debe ser texto')
            .bail().trim().notEmpty().withMessage('El campo aulas es obligatorio')
            .isLength({ max: 100 }).withMessage('El campo aulas no debe superar 100 caracteres'),
        body('asignatura').isString().withMessage('El campo asignatura debe ser texto')
            .bail().trim().notEmpty().withMessage('El campo asignatura es obligatorio')
            .isLength({ max: 15 }).withMessage('El campo asignatura no debe superar 15 caracteres'),
    ];

/**
 * @swagger
 * tags:
 *   name: Horarios
 *   description: Administración de los horarios de clase
 */

/**
 * @swagger
 * /api/horarios/horario:
 *   post:
 *     summary: Crear un horario de clase
 *     tags: [Horarios]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/HorarioEntrada'
 *     responses:
 *       201:
 *         description: Horario creado
 *       400:
 *         description: Datos inválidos
 */
<<<<<<< HEAD
router.post('/horario', [
    body('dias').trim().notEmpty().withMessage('El campo dias es obligatorio')
        .isLength({ max: 80 }).withMessage('El campo dias no puede superar 80 caracteres'),
    body('horas').trim().notEmpty().withMessage('El campo horas es obligatorio')
        .isLength({ max: 20 }).withMessage('El campo horas no puede superar 20 caracteres'),
    body('aulas').trim().notEmpty().withMessage('El campo aulas es obligatorio')
        .isLength({ max: 50 }).withMessage('El campo aulas no puede superar 50 caracteres'),
    body('asignatura').trim().notEmpty().withMessage('El campo asignatura es obligatorio')
        .isLength({ max: 100 }).withMessage('El campo asignatura no puede superar 100 caracteres'),
], controladorHorario.crearHorario);
=======
router.post('/horario', validacionesHorario, exigirEstudiante, controladorHorario.crearHorario);
>>>>>>> 2706b4e (Add new document for study analysis (1796267637278-974652936.docx))

/**
 * @swagger
 * /api/horarios/horarios:
 *   get:
 *     summary: Listar horarios de clase
 *     tags: [Horarios]
 *     responses:
 *       200:
 *         description: Lista de horarios
 */
router.get('/horarios', controladorHorario.obtenerHorarios);

/**
 * @swagger
 * /api/horarios/horario/{id}:
 *   get:
 *     summary: Obtener un horario por ID
 *     tags: [Horarios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Horario encontrado
 *       404:
 *         description: Horario no encontrado
 */
router.get('/horario/:id', controladorHorario.listarHorarioPorId);

/**
 * @swagger
 * /api/horarios/horario/{id}:
 *   put:
 *     summary: Actualizar un horario
 *     tags: [Horarios]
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
 *             $ref: '#/components/schemas/HorarioEntrada'
 *     responses:
 *       200:
 *         description: Horario actualizado
 *       404:
 *         description: Horario no encontrado
 */
<<<<<<< HEAD
router.put('/horario/:id', [
    body('dias').trim().notEmpty().withMessage('El campo dias es obligatorio')
        .isLength({ max: 80 }).withMessage('El campo dias no puede superar 80 caracteres'),
    body('horas').trim().notEmpty().withMessage('El campo horas es obligatorio')
        .isLength({ max: 20 }).withMessage('El campo horas no puede superar 20 caracteres'),
    body('aulas').trim().notEmpty().withMessage('El campo aulas es obligatorio')
        .isLength({ max: 50 }).withMessage('El campo aulas no puede superar 50 caracteres'),
    body('asignatura').trim().notEmpty().withMessage('El campo asignatura es obligatorio')
        .isLength({ max: 100 }).withMessage('El campo asignatura no puede superar 100 caracteres'),
], controladorHorario.actualizarHorario);
=======
router.put('/horario/:id', validacionesHorario, controladorHorario.actualizarHorario);
>>>>>>> 2706b4e (Add new document for study analysis (1796267637278-974652936.docx))

/**
 * @swagger
 * /api/horarios/horario/{id}:
 *   delete:
 *     summary: Eliminar un horario
 *     tags: [Horarios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Horario eliminado
 *       404:
 *         description: Horario no encontrado
 */
router.delete('/horario/:id', controladorHorario.eliminarHorario);

/**
 * @swagger
 * components:
 *   schemas:
 *     HorarioEntrada:
 *       type: object
 *       required: [dias, horas, aulas, asignatura]
 *       properties:
 *         dias:
 *           type: string
 *         maxLength: 80
 *         horas:
 *           type: string
 *         maxLength: 20
 *         aulas:
 *           type: string
 *         maxLength: 100
 *         asignatura:
 *           type: string
 *         maxLength: 15
 *         estudianteId:
 *           type: integer
 *           readOnly: true
 *           description: Lo asigna el JWT; los registros históricos pueden ser null
 */
module.exports = router;