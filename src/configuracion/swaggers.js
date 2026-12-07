const path = require('path');
const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Programación Móvil II',
      version: '1.0.0',
      description: 'Documentación de la API del proyecto.\n\nInicia sesión con correo y contraseña. Si olvidaste tu contraseña, solicita un código temporal por correo y úsalo para establecer una nueva contraseña. Copia el token JWT de inicio de sesión en Authorize para usar las rutas protegidas y cierra la sesión al terminar.'
    },
    servers: [
      {
        url: 'http://localhost:3001',
        description: 'Servidor local'
      }
    ],
    security: [
      {
        bearerAuth: []
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    }
  },
  apis: [
    path.resolve(__dirname, '../rutas/*.js').replace(/\\/g, '/')
  ]
};

const swaggerSpec = swaggerJsDoc(options);

module.exports = (app) => {
  const ordenAutenticacion = [
    '/api/autenticacion/solicitar-recuperacion',
    '/api/autenticacion/restablecer-contrasena',
    '/api/autenticacion/iniciarsesion',
    '/api/autenticacion/perfil',
    '/api/autenticacion/cerrarsesion',
  ];

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    tagsSorter: 'alpha',
    operationsSorter: (a, b) => {
      const pathA = a.get('path');
      const pathB = b.get('path');
      const ordenA = ordenAutenticacion.indexOf(pathA);
      const ordenB = ordenAutenticacion.indexOf(pathB);

      if (ordenA !== -1 || ordenB !== -1) {
        if (ordenA === -1) return 1;
        if (ordenB === -1) return -1;
        return ordenA - ordenB;
      }

      return pathA.localeCompare(pathB)
        || a.get('method').localeCompare(b.get('method'));
    },
  }));
  app.get('/api-docs-json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
};