const { Router } = require('express');
const controladorMatriculas = require('../controladores/controladorMatriculas');
const { body, query, validationResult } = require('express-validator');
const { autorizar } = require('../configuracion/passport');
const Matricula = require('../modelos/matricula');
const Estudiante = require('../modelos/estudiante');
const Asignatura = require('../modelos/asignatura');
const Periodo = require('../modelos/periodo');
const router = Router();

const validarExistencia = (Modelo, entidad) => async (value) => {
  if (!await Modelo.findByPk(value)) {
    throw new Error(`El ${entidad} indicado no existe`);
  }
  return true;
};

const autorizarCrearMatricula = async (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return next();
  }

  if (req.user.rol === 'administrador') {
    return next();
  }

  if (req.user.rol !== 'estudiante' || !req.estudiante) {
    return res.status(403).json({ error: 'No tiene permisos para crear esta matrícula' });
  }

  if (Number(req.body.estudiante_id) !== req.estudiante.id) {
    return res.status(403).json({ error: 'Solo puede crear matrículas para su propio perfil' });
  }

  if (req.body.estado && !['pendiente', 'encurso'].includes(req.body.estado)) {
    return res.status(403).json({ error: 'Solo puede crear matrículas pendientes o en curso' });
  }

  try {
    const asignatura = await Asignatura.findByPk(req.body.asignatura_id, {
      attributes: ['id', 'estado', 'carreraId'],
    });

    if (
      !asignatura
      || !asignatura.estado
      || asignatura.carreraId !== req.estudiante.carreraId
    ) {
      return res.status(403).json({
        error: 'Solo puede matricularse en asignaturas activas de su carrera',
      });
    }

    return next();
  } catch (error) {
    console.error('Error al autorizar la creación de la matrícula:', error);
    return res.status(500).json({ error: 'No se pudo validar la matrícula' });
  }
};

// Validaciones del cuerpo de la solicitud
const validacionesCuerpo = [
  body('estudiante_id')
    .notEmpty().withMessage('El ID del estudiante es obligatorio')
    .isInt({ min: 1 }).withMessage('El ID del estudiante debe ser un número entero válido')
    .bail().custom(validarExistencia(Estudiante, 'estudiante')),

  body('asignatura_id')
    .notEmpty().withMessage('El ID de la asignatura es obligatorio')
    .isInt({ min: 1 }).withMessage('El ID de la asignatura debe ser un número entero válido')
    .bail().custom(validarExistencia(Asignatura, 'asignatura')),

  body('periodo')
    .notEmpty().withMessage('El periodo es obligatorio')
    .isInt({ min: 1 }).withMessage('El periodo debe ser el ID entero de un período académico')
    .bail().custom(validarExistencia(Periodo, 'período')),

  body('estado')
    .optional()
    .isIn(['pendiente', 'encurso', 'aprobada', 'reprobada'])
    .withMessage('El estado debe ser pendiente, encurso, aprobada o reprobada'),
];

/**
 * @swagger
 * /api/matriculas:
 *   get:
 *     summary: Obtener las matrículas propias o todas (administrador)
 *     tags: [Matrículas]
 *     responses:
 *       200:
 *         description: Lista de matrículas obtenida exitosamente
 */
router.get('/',
  controladorMatriculas.obtenerMatriculas
);

/**
 * @swagger
 * /api/matriculas/buscarid:
 *   get:
 *     summary: Obtener una matrícula por su ID
 *     tags: [Matrículas]
 *     parameters:
 *       - in: query
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID de la matrícula
 *     responses:
 *       200:
 *         description: Matrícula encontrada exitosamente
 *       404:
 *         description: Matrícula no encontrada
 */
router.get('/buscarid',
  query('id')
    .notEmpty().withMessage('El ID de la matrícula es obligatorio')
    .isInt({ min: 1 }).withMessage('El ID debe ser un número entero válido'),
  controladorMatriculas.obtenerMatriculaPorId
);

/**
 * @swagger
 * /api/matriculas/guardar:
 *   post:
 *     summary: Registrar matrícula propia o de otro estudiante (administrador)
 *     description: El estudiante solo puede crear matrículas propias en asignaturas activas de su carrera y con estado pendiente o encurso. El administrador puede registrar matrículas de cualquier estudiante y estado.
 *     tags: [Matrículas]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MatriculaEntrada'
 *     responses:
 *       201:
 *         description: Matrícula creada exitosamente
 *       400:
 *         description: Error en la validación
 */
router.post('/guardar',
  ...validacionesCuerpo,
  autorizarCrearMatricula,
  controladorMatriculas.crearMatricula
);

/**
 * @swagger
 * /api/matriculas/actualizar:
 *   put:
 *     summary: Actualizar una matrícula completa (solo administrador; enviar todos los campos principales)
 *     tags: [Matrículas]
 *     parameters:
 *       - in: query
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID de la matrícula a actualizar
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MatriculaEntrada'
 *     responses:
 *       200:
 *         description: Matrícula actualizada exitosamente
 *       404:
 *         description: Matrícula no encontrada
 */
router.put('/actualizar',
  autorizar('administrador'),
  query('id')
    .notEmpty().withMessage('El ID de la matrícula es obligatorio')
    .isInt({ min: 1 }).withMessage('El ID debe ser un número entero válido'),
  ...validacionesCuerpo,
  controladorMatriculas.actualizarMatricula
);

/**
 * @swagger
 * /api/matriculas/eliminar:
 *   delete:
 *     summary: Eliminar una matrícula (solo administrador)
 *     tags: [Matrículas]
 *     parameters:
 *       - in: query
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID de la matrícula a eliminar
 *     responses:
 *       200:
 *         description: Matrícula eliminada exitosamente
 *       404:
 *         description: Matrícula no encontrada
 */
router.delete('/eliminar',
  autorizar('administrador'),
  query('id')
    .notEmpty().withMessage('El ID de la matrícula es obligatorio')
    .isInt({ min: 1 }).withMessage('El ID debe ser un número entero válido'),
  controladorMatriculas.eliminarMatricula
);

/**
 * @swagger
 * components:
 *   schemas:
 *     MatriculaEntrada:
 *       type: object
 *       required:
 *         - estudiante_id
 *         - asignatura_id
 *         - periodo
 *       properties:
 *         estudiante_id:
 *           type: integer
 *           description: ID propio para estudiantes; el administrador puede elegir cualquier estudiante
 *         asignatura_id:
 *           type: integer
 *           description: ID de la asignatura
 *         periodo:
 *           type: integer
 *           description: ID del período académico
 *         estado:
 *           type: string
 *           enum:
 *             - pendiente
 *             - encurso
 *             - aprobada
 *             - reprobada
 *           description: Estado de la matrícula
 *
 *     Matricula:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         estudiante_id:
 *           type: integer
 *         asignatura_id:
 *           type: integer
 *         periodo:
 *           type: integer
 *         estado:
 *           type: string
 */
module.exports = router;
