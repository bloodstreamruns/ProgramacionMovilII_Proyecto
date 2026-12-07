const { Router } = require('express');
const { body, query } = require('express-validator');
const { rateLimit } = require('express-rate-limit');
const controladorAutenticacion = require('../controladores/controladorAutenticacion');
const { autenticar } = require('../configuracion/passport');

const router = Router();
router.get('/carreras-registro', controladorAutenticacion.listarCarrerasRegistro);

const limitarSolicitudesPin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de solicitudes de recuperación. Intente más tarde.' },
});
const limitarRestablecimientos = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de intentos de recuperación. Intente más tarde.' },
});
const limitarIniciosSesion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de intentos de inicio de sesión. Intente más tarde.' },
});
const limitarRegistros = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de registros. Intente más tarde.' },
});

/**
 * @swagger
 * /api/autenticacion/registro:
 *   post:
 *     summary: Registrar una cuenta y su perfil de estudiante
 *     description: >
 *       Envía los datos de carreraNueva junto con la cuenta de estudiante.
 *       La carrera y el perfil se guardan en una transacción.
 *     tags: [Autenticación]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegistroEstudianteEntrada'
 *     responses:
 *       201:
 *         description: Cuenta y perfil creados correctamente
 *       400:
 *         description: Datos inválidos o carrera no disponible
 *       409:
 *         description: Datos duplicados o carrera creada por otro registro
 *       429:
 *         description: Demasiados registros desde esta dirección
 */
router.post(
  '/registro',
  body('correoElectronico').isString().trim().isEmail().isLength({ max: 100 }).normalizeEmail()
    .withMessage('El correo debe ser válido y tener un máximo de 100 caracteres'),
  body('contrasena').isString().isLength({ min: 8, max: 128 })
    .withMessage('La contraseña debe tener entre 8 y 128 caracteres'),
  body('identidad').isString().matches(/^\d{13}$/)
    .withMessage('La identidad debe contener exactamente 13 dígitos'),
  body('cuenta').isString().trim().notEmpty().isLength({ max: 20 })
    .withMessage('La cuenta es obligatoria y debe tener un máximo de 20 caracteres'),
  body('primerNombre').isString().trim().notEmpty().isLength({ max: 50 })
    .withMessage('El primer nombre es obligatorio y debe tener un máximo de 50 caracteres'),
  body('segundoNombre').optional({ nullable: true }).isString().trim().isLength({ max: 50 })
    .withMessage('El segundo nombre debe tener un máximo de 50 caracteres'),
  body('primerApellido').isString().trim().notEmpty().isLength({ max: 50 })
    .withMessage('El primer apellido es obligatorio y debe tener un máximo de 50 caracteres'),
  body('segundoApellido').optional({ nullable: true }).isString().trim().isLength({ max: 50 })
    .withMessage('El segundo apellido debe tener un máximo de 50 caracteres'),
  body('carreraNueva').isObject()
    .withMessage('Los datos de la nueva carrera deben ser un objeto'),
  body('carreraNueva.codigo').isString().trim().isLength({ min: 1, max: 10 })
    .withMessage('El código de la carrera debe tener entre 1 y 10 caracteres'),
  body('carreraNueva.nombre').isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre de la carrera debe tener entre 2 y 100 caracteres'),
  body('carreraNueva.descripcion').optional({ nullable: true }).isString()
    .withMessage('La descripción de la carrera debe ser texto'),
  body('carreraNueva.grado').isIn(['Licenciatura', 'Maestría', 'Doctorado'])
    .withMessage('El grado debe ser Licenciatura, Maestría o Doctorado'),
  limitarRegistros,
  controladorAutenticacion.registrar,
);

/**
 * @swagger
 * tags:
 *   name: Autenticación
 *   description: Rutas para el inicio y cierre de sesión
 */

/**
 * @swagger
 * /api/autenticacion/iniciarsesion:
 *   post:
 *     summary: Iniciar sesión con correo y contraseña
 *     tags: [Autenticación]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CredencialesEntrada'
 *     responses:
 *       200:
 *         description: Sesión iniciada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SesionRespuesta'
 *       400:
 *         description: Error en la solicitud (validación fallida)
 *       401:
 *         description: Credenciales incorrectas
 *       429:
 *         description: Demasiados intentos de inicio de sesión
 */
router.post(
  '/iniciarsesion',
  body('usuario')
    .trim()
    .notEmpty()
    .withMessage('El correo electrónico o nombre de usuario es obligatorio'),
  body('contrasena')
    .isString()
    .withMessage('La contraseña debe ser texto')
    .notEmpty()
    .withMessage('La contraseña es obligatoria'),
  limitarIniciosSesion,
  controladorAutenticacion.iniciarSesion
);

/**
 * @swagger
 * /api/autenticacion/solicitar-recuperacion:
 *   post:
 *     summary: Solicitar un código para restablecer la contraseña
 *     tags: [Autenticación]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correoElectronico]
 *             properties:
 *               correoElectronico:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Respuesta genérica para proteger la existencia de las cuentas
 *       400:
 *         description: Correo inválido
 *       429:
 *         description: Demasiadas solicitudes de recuperación
 *       500:
 *         description: No se pudo enviar el correo
 */
router.post(
  '/solicitar-recuperacion',
  body('correoElectronico')
    .isString()
    .withMessage('El correo debe ser texto')
    .trim()
    .isEmail()
    .withMessage('Ingresa un correo electrónico válido')
    .normalizeEmail(),
  limitarSolicitudesPin,
  controladorAutenticacion.solicitarRecuperacion
);

/**
 * @swagger
 * /api/autenticacion/restablecer-contrasena:
 *   post:
 *     summary: Verificar el PIN recibido y establecer una contraseña nueva
 *     tags: [Autenticación]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correoElectronico, pin, nuevaContrasena]
 *             properties:
 *               correoElectronico:
 *                 type: string
 *                 format: email
 *               pin:
 *                 type: string
 *                 pattern: '^\\d{6}$'
 *               nuevaContrasena:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 128
 *     responses:
 *       200:
 *         description: Contraseña restablecida
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: Código incorrecto o vencido
 *       429:
 *         description: Demasiados intentos
 */
router.post(
  '/restablecer-contrasena',
  body('correoElectronico').isString().trim().isEmail().normalizeEmail()
    .withMessage('Ingresa un correo electrónico válido'),
  body('pin').isString().matches(/^\d{6}$/)
    .withMessage('El PIN debe tener exactamente seis dígitos'),
  body('nuevaContrasena').isString().isLength({ min: 8, max: 128 })
    .withMessage('La contraseña debe tener entre 8 y 128 caracteres'),
  limitarRestablecimientos,
  controladorAutenticacion.restablecerContrasena
);

/**
 * @swagger
 * /api/autenticacion/perfil:
 *   get:
 *     summary: 3. Obtener los datos del usuario autenticado
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil obtenido exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PerfilRespuesta'
 *       401:
 *         description: Token inválido o sesión no activa
 */
router.get('/perfil', autenticar, controladorAutenticacion.obtenerPerfil);

/**
 * @swagger
 * /api/autenticacion/cerrarsesion:
 *   post:
 *     summary: 4. Cerrar la sesión actual o todas las sesiones del usuario
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: todas
 *         schema:
 *           type: boolean
 *         description: Si es true, revoca todas las sesiones activas del usuario
 *     responses:
 *       200:
 *         description: Sesión cerrada exitosamente
 *       401:
 *         description: Token inválido o sesión no activa
 *       404:
 *         description: No se encontró una sesión activa para cerrar
 */
router.post('/cerrarsesion',
  query('todas').optional().isBoolean().withMessage('El parámetro todas debe ser un valor booleano'),
  autenticar,
  controladorAutenticacion.cerrarSesion
);

/**
 * @swagger
 * components:
 *   schemas:
 *     CarreraRegistro:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         codigo:
 *           type: string
 *         nombre:
 *           type: string
 *         grado:
 *           type: string
 *           enum: [Licenciatura, Maestría, Doctorado]
 *     RegistroEstudianteEntrada:
 *       type: object
 *       required:
 *         - correoElectronico
 *         - contrasena
 *         - identidad
 *         - cuenta
 *         - primerNombre
 *         - primerApellido
 *         - carreraNueva
 *       properties:
 *         correoElectronico:
 *           type: string
 *           format: email
 *         contrasena:
 *           type: string
 *           format: password
 *           minLength: 8
 *           maxLength: 128
 *         identidad:
 *           type: string
 *           pattern: '^\d{13}$'
 *         cuenta:
 *           type: string
 *           maxLength: 20
 *         primerNombre:
 *           type: string
 *           maxLength: 50
 *         segundoNombre:
 *           type: string
 *           nullable: true
 *           maxLength: 50
 *         primerApellido:
 *           type: string
 *           maxLength: 50
 *         segundoApellido:
 *           type: string
 *           nullable: true
 *           maxLength: 50
 *         carreraNueva:
 *           type: object
 *           required: [codigo, nombre, grado]
 *           properties:
 *             codigo:
 *               type: string
 *               minLength: 1
 *               maxLength: 10
 *             nombre:
 *               type: string
 *               minLength: 2
 *               maxLength: 100
 *             descripcion:
 *               type: string
 *               nullable: true
 *             grado:
 *               type: string
 *               enum: [Licenciatura, Maestría, Doctorado]
 *     CredencialesEntrada:
 *       type: object
 *       required:
 *         - usuario
 *         - contrasena
 *       properties:
 *         usuario:
 *           type: string
 *           description: Correo electrónico o nombre de usuario
 *           example: usuario@correo.com
 *         contrasena:
 *           type: string
 *           format: password
 *           example: MiContrasena123
 *     SesionRespuesta:
 *       type: object
 *       properties:
 *         mensaje:
 *           type: string
 *           example: Inicio de sesión exitoso
 *         token:
 *           type: string
 *           description: Token JWT para autorizar rutas protegidas
 *         usuario:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             nombre:
 *               type: string
 *             correoElectronico:
 *               type: string
 *             rol:
 *               type: string
 *               enum: [administrador, estudiante]
 *         estudiante:
 *           allOf:
 *             - $ref: '#/components/schemas/EstudiantePerfil'
 *           nullable: true
 *     PerfilRespuesta:
 *       type: object
 *       properties:
 *         mensaje:
 *           type: string
 *         usuario:
 *           type: object
 *         estudiante:
 *           allOf:
 *             - $ref: '#/components/schemas/EstudiantePerfil'
 *           nullable: true
 *     EstudiantePerfil:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         identidad:
 *           type: string
 *         cuenta:
 *           type: string
 *         primerNombre:
 *           type: string
 *         segundoNombre:
 *           type: string
 *           nullable: true
 *         primerApellido:
 *           type: string
 *         segundoApellido:
 *           type: string
 *           nullable: true
 *         correoElectronico:
 *           type: string
 *           format: email
 *         carreraId:
 *           type: integer
 *         usuarioId:
 *           type: integer
 *         carrera:
 *           $ref: '#/components/schemas/CarreraRegistro'
 */
module.exports = router;