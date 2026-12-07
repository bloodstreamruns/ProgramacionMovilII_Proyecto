const { validationResult } = require('express-validator');
const argon2 = require('argon2');
const { randomInt } = require('crypto');
const db = require('../configuracion/db');
const Usuario = require('../modelos/usuario');
const Sesion = require('../modelos/sesion');
const Estudiante = require('../modelos/estudiante');
const Carrera = require('../modelos/carreras');
const { getToken } = require('../configuracion/passport');
const { hashToken, obtenerTokenDeRequest } = require('../utilerias/autenticacion');
const { enviarCorreo } = require('../configuracion/correo');

const listarCarrerasRegistro = async (req, res) => {
  try {
    const carreras = await Carrera.findAll({
      where: { estado: true },
      attributes: ['id', 'codigo', 'nombre', 'grado'],
      order: [['nombre', 'ASC']],
    });
    return res.json(carreras);
  } catch (error) {
    console.error('Error al listar carreras para registro:', error);
    return res.status(500).json({ error: 'Error interno al listar las carreras' });
  }
};

const registrar = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    correoElectronico,
    contrasena,
    identidad,
    cuenta,
    primerNombre,
    segundoNombre = null,
    primerApellido,
    segundoApellido = null,
    carreraNueva,
  } = req.body;

  const nombre = [
    primerNombre,
    segundoNombre,
    primerApellido,
    segundoApellido,
  ].filter(Boolean).join(' ').trim();

  if (nombre.length > 100) {
    return res.status(400).json({ error: 'El nombre completo no puede superar 100 caracteres' });
  }

  try {
    const registro = await db.transaction(async (transaction) => {
      const carrera = await Carrera.create({
        codigo: carreraNueva.codigo,
        nombre: carreraNueva.nombre,
        descripcion: carreraNueva.descripcion || null,
        grado: carreraNueva.grado,
      }, { transaction });

      const usuario = await Usuario.create({
        nombre,
        correoElectronico,
        contrasena,
        rol: 'estudiante',
      }, { transaction });

      const estudiante = await Estudiante.create({
        identidad,
        cuenta,
        primerNombre,
        segundoNombre: segundoNombre || null,
        primerApellido,
        segundoApellido: segundoApellido || null,
        correoElectronico,
        carreraId: carrera.id,
        usuarioId: usuario.id,
      }, { transaction });

      return { usuario, estudiante, carrera };
    });

    return res.status(201).json({
      mensaje: 'Cuenta y perfil de estudiante creados correctamente',
      usuario: registro.usuario,
      estudiante: {
        ...registro.estudiante.toJSON(),
        carrera: {
          id: registro.carrera.id,
          codigo: registro.carrera.codigo,
          nombre: registro.carrera.nombre,
          grado: registro.carrera.grado,
        },
      },
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        error: 'El correo, nombre, identidad, cuenta o carrera ya está registrado',
        codigo: 'REGISTRO_DUPLICADO',
      });
    }
    console.error('Error al registrar estudiante:', error);
    return res.status(500).json({ error: 'Error interno al registrar la cuenta' });
  }
};

// Iniciar sesión con correo/nombre y contraseña
const iniciarSesion = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { usuario: identificador, contrasena } = req.body;

  try {
    // Buscar usuario por correo electrónico o por nombre
    const usuarioEncontrado = await Usuario.findOne({
      where: identificador.includes('@')
        ? { correoElectronico: identificador }
        : { nombre: identificador },
    });

    if (!usuarioEncontrado) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        codigo: 'CREDENCIALES_INVALIDAS',
      });
    }

    // Verificar si el usuario está activo
    if (usuarioEncontrado.estado === false || usuarioEncontrado.estado === 0) {
      return res.status(403).json({
        error: 'El usuario se encuentra inactivo o deshabilitado',
        codigo: 'USUARIO_INACTIVO',
      });
    }

    const credencialesValidas = await argon2.verify(
      usuarioEncontrado.contrasena,
      contrasena
    );

    if (!credencialesValidas) {
      // Incrementar intentos fallidos
      usuarioEncontrado.intentosFallidos = (usuarioEncontrado.intentosFallidos || 0) + 1;
      await usuarioEncontrado.save();

      return res.status(401).json({
        error: 'Credenciales inválidas',
        codigo: 'CREDENCIALES_INVALIDAS',
      });
    }

    let estudiante = null;
    if (usuarioEncontrado.rol === 'estudiante') {
      estudiante = await Estudiante.findOne({
        where: { usuarioId: usuarioEncontrado.id },
        include: [{
          model: Carrera,
          as: 'carrera',
          attributes: ['id', 'codigo', 'nombre', 'grado'],
        }],
      });
      if (!estudiante) {
        return res.status(403).json({
          error: 'La cuenta no tiene un perfil estudiantil vinculado.',
        });
      }
    }

    // Reiniciar intentos fallidos al tener éxito
    usuarioEncontrado.intentosFallidos = 0;
    await usuarioEncontrado.save();

    // Generar token JWT con Passport/jsonwebtoken
    const payload = {
      id: usuarioEncontrado.id,
      nombre: usuarioEncontrado.nombre,
      correoElectronico: usuarioEncontrado.correoElectronico,
      rol: usuarioEncontrado.rol,
    };

    const token = getToken(payload);

    // No emitir un token si no puede guardarse la sesión que autoriza su uso.
    try {
      await db.transaction(async (transaction) => {
        await Sesion.update(
          { estado: 'cerrada', fechaFin: new Date() },
          {
            where: { usuarioId: usuarioEncontrado.id, estado: 'activa' },
            transaction,
          }
        );

        await Sesion.create({
          usuarioId: usuarioEncontrado.id,
          token: hashToken(token),
          ip: req.ip || req.connection?.remoteAddress || '127.0.0.1',
          fechaInicio: new Date(),
          estado: 'activa',
        }, { transaction });
      });
    } catch (sesionError) {
      console.error('No se pudo registrar la sesión de autenticación:', sesionError);
      return res.status(500).json({
        error: 'No se pudo registrar la sesión. No se emitió un token de acceso.',
      });
    }

    return res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: payload,
      estudiante,
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({ error: 'Error interno al procesar el inicio de sesión' });
  }
};

// Cerrar sesión: invalida el token actual (o todas las sesiones del usuario con ?todas=true)
const cerrarSesion = async (req, res) => {
  try {
    const esTodas = req.query.todas === 'true';
    const where = { usuarioId: req.user.id, estado: 'activa' };

    if (!esTodas) {
      where.token = hashToken(obtenerTokenDeRequest(req));
    }

    const [cerradas] = await Sesion.update(
      { estado: esTodas ? 'revocada' : 'cerrada', fechaFin: new Date() },
      { where }
    );

    if (cerradas === 0) {
      return res.status(404).json({ error: 'No se encontró una sesión activa para cerrar' });
    }

    return res.json({
      mensaje: esTodas
        ? `Se cerraron ${cerradas} sesión(es) correctamente`
        : 'Sesión cerrada correctamente',
    });
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    return res.status(500).json({ error: 'Error interno al cerrar la sesión' });
  }
};

// Generar un token de prueba (útil para pruebas en Swagger y Postman)
const generarTokenPrueba = async (req, res) => {
  const { id = 1, nombre = 'UsuarioPrueba', rol = 'administrador' } = req.body || {};
  try {
    const payload = { id, nombre, rol };
    const token = getToken(payload);
    res.json({
      mensaje: 'Token de prueba generado correctamente',
      token,
      datos: payload,
      instrucciones: 'Use este token en la cabecera: Authorization: Bearer ' + token,
    });
  } catch (error) {
    console.error('Error al generar token de prueba:', error);
    res.status(500).json({ error: 'Error al generar token de prueba' });
  }
};

// Obtener perfil del usuario actualmente autenticado
const obtenerPerfil = async (req, res) => {
  try {
    const estudiante = req.user.rol === 'estudiante'
      ? await Estudiante.findOne({
        where: { usuarioId: req.user.id },
        include: [{ model: Carrera, as: 'carrera', attributes: ['id', 'codigo', 'nombre', 'grado'] }],
      })
      : null;

    res.json({
      mensaje: 'Usuario autenticado correctamente con Passport',
      usuario: req.user,
      estudiante,
    });
  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
};

const solicitarRecuperacion = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.warn('[Recuperación] Solicitud rechazada por datos inválidos.');
    return res.status(400).json({ errors: errors.array() });
  }

  const { correoElectronico } = req.body;
  const respuestaGenerica = {
    mensaje: 'Si el correo está asociado a una cuenta activa, recibirá un código para restablecer su contraseña.',
  };
  console.info('[Recuperación] Solicitud de código recibida.');

  try {
    const usuarioEncontrado = await Usuario.findOne({ where: { correoElectronico } });

    if (!usuarioEncontrado) {
      return res.json(respuestaGenerica);
    }

    if (usuarioEncontrado.estado === false || usuarioEncontrado.estado === 0) {
      return res.json(respuestaGenerica);
    }

    const pinTemporal = randomInt(100000, 1000000).toString();
    const pinHasheado = await argon2.hash(pinTemporal);
    const expiracion = new Date(Date.now() + 10 * 60 * 1000);
    usuarioEncontrado.pinAutenticacion = pinHasheado;
    usuarioEncontrado.pinAutenticacionExpira = expiracion;
    await usuarioEncontrado.save();

    try {
      await enviarCorreo(
        usuarioEncontrado.correoElectronico,
        'Código para restablecer tu contraseña',
        `Hola ${usuarioEncontrado.nombre},\n\nTu código para restablecer la contraseña es: ${pinTemporal}\n\nEl código vence en 10 minutos y solo puede usarse una vez. Si no solicitaste este cambio, ignora este correo.`
      );
    } catch (error) {
      try {
        await Usuario.update(
          { pinAutenticacion: null, pinAutenticacionExpira: null },
          { where: { id: usuarioEncontrado.id, pinAutenticacion: pinHasheado } }
        );
      } catch (invalidacionError) {
        console.error('[Recuperación] No se pudo invalidar el código no enviado:', invalidacionError.message);
      }
      throw error;
    }

    return res.json(respuestaGenerica);
  } catch (error) {
    console.error('[Recuperación] No se pudo procesar la solicitud:', error.message);
    return res.status(500).json({ error: 'No se pudo enviar el código de recuperación' });
  }
};

const restablecerContrasena = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { correoElectronico, nuevaContrasena, pin } = req.body;

  try {
    const restablecida = await db.transaction(async (transaction) => {
      const usuarioEncontrado = await Usuario.findOne({
        where: { correoElectronico },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (
        !usuarioEncontrado
        || usuarioEncontrado.estado === false
        || usuarioEncontrado.estado === 0
        || !usuarioEncontrado.pinAutenticacion
        || !usuarioEncontrado.pinAutenticacionExpira
        || new Date(usuarioEncontrado.pinAutenticacionExpira).getTime() <= Date.now()
      ) {
        return false;
      }

      const pinValido = await argon2.verify(usuarioEncontrado.pinAutenticacion, pin);
      if (!pinValido) return false;

      usuarioEncontrado.contrasena = nuevaContrasena;
      usuarioEncontrado.pinAutenticacion = null;
      usuarioEncontrado.pinAutenticacionExpira = null;
      usuarioEncontrado.intentosFallidos = 0;
      await usuarioEncontrado.save({ transaction });

      await Sesion.update(
        { estado: 'revocada', fechaFin: new Date() },
        { where: { usuarioId: usuarioEncontrado.id, estado: 'activa' }, transaction }
      );

      return true;
    });

    if (!restablecida) {
      return res.status(401).json({
        error: 'El código es incorrecto o venció. Solicita uno nuevo e inténtalo otra vez.',
        codigo: 'CODIGO_RECUPERACION_INVALIDO',
      });
    }

    return res.json({ mensaje: 'Contraseña restablecida. Ya puedes iniciar sesión con tu nueva contraseña.' });
  } catch (error) {
    console.error('Error al restablecer contraseña:', error);
    return res.status(500).json({ error: 'No se pudo restablecer la contraseña' });
  }
};

module.exports = {
  listarCarrerasRegistro,
  registrar,
  iniciarSesion,
  cerrarSesion,
  generarTokenPrueba,
  obtenerPerfil,
  solicitarRecuperacion,
  restablecerContrasena,
};