const Estudiante = require('../modelos/estudiante');

const resolverEstudiante = async (req, res, next) => {
  if (req.user.rol !== 'estudiante') {
    return next();
  }

  try {
    const estudiante = await Estudiante.findOne({ where: { usuarioId: req.user.id } });
    if (!estudiante) {
      return res.status(403).json({ error: 'La cuenta no tiene un perfil estudiantil vinculado' });
    }

    req.estudiante = estudiante;
    return next();
  } catch (error) {
    console.error('Error al resolver el perfil estudiantil:', error);
    return res.status(500).json({ error: 'No se pudo resolver el perfil estudiantil' });
  }
};

const exigirEstudiante = (req, res, next) => {
  if (!req.estudiante) {
    return res.status(403).json({ error: 'Esta operación requiere una cuenta de estudiante' });
  }
  return next();
};

module.exports = { resolverEstudiante, exigirEstudiante };
