const { Router } = require('express');
const { autenticar, autorizar } = require('./configuracion/passport');
const { resolverEstudiante } = require('./utilerias/estudianteAutenticado');
const router = Router();

router.use('/autenticacion', require('./rutas/rutasAutenticacion'));
router.use('/usuarios', autenticar, autorizar('administrador'), require('./rutas/rutasUsuarios'));
router.use('/carreras', autenticar, require('./rutas/rutasCarreras'));
router.use('/estudiantes', autenticar, resolverEstudiante, require('./rutas/rutasEstudiantes'));
router.use('/asignaturas', autenticar, require('./rutas/rutasAsignaturas'));
router.use('/periodos', autenticar, require('./rutas/rutasPeriodo'));
router.use('/matriculas', autenticar, resolverEstudiante, require('./rutas/rutasMatricula'));
router.use('/horarios', autenticar, resolverEstudiante, require('./rutas/rutasHorarios'));
router.use('/eventos', autenticar, resolverEstudiante, require('./rutas/rutasEventos'));
router.use('/recordatorios', autenticar, require('./rutas/rutasRecordatorios'));
router.use('/metas', autenticar, resolverEstudiante, require('./rutas/rutasMetas'));
router.use('/tareas', autenticar, resolverEstudiante, require('./rutas/rutasTareas'));
router.use('/apuntes', autenticar, resolverEstudiante, require('./rutas/rutasApunte'));
router.use('/archivos', autenticar, require('./rutas/rutasArchivos'));
router.use('/calificaciones', autenticar, resolverEstudiante, require('./rutas/rutasCalificaciones'));
router.use('/evaluaciones', autenticar, resolverEstudiante, require('./rutas/rutasEvaluaciones'));

module.exports = router;