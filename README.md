# ProgramacionMovilII_Proyecto

## Registro y conexión desde Expo

El registro `POST /api/autenticacion/registro` recibe los datos de la carrera ingresados en la app y crea carrera, usuario y estudiante en una sola transacción. No necesita consultar carreras antes del registro.

El inicio de sesión usa únicamente correo y contraseña. Para recuperar una contraseña, usa `POST /api/autenticacion/solicitar-recuperacion` y luego `POST /api/autenticacion/restablecer-contrasena` con el código recibido y la nueva contraseña. El código expira a los 10 minutos, es de un solo uso y restablecer la contraseña revoca las sesiones activas. En bases existentes, ejecuta `npm run migrar:recuperacion-contrasena` una vez para asegurar las columnas de PIN y vencimiento.

El servidor permite CORS para `localhost` y `127.0.0.1` en cualquier puerto de desarrollo. Para otro origen, define `CORS_ORIGINS` con los orígenes permitidos separados por comas y reinicia el backend. En un teléfono físico, configura `EXPO_PUBLIC_API_URL` en la app con la dirección IP local del equipo que ejecuta la API, por ejemplo `http://192.168.1.20:3001/api`.

## Datos por estudiante y perfil

Las rutas de horarios, tareas, calificaciones, metas, eventos y matrículas obtienen el perfil del estudiante mediante `req.user.id`; enviar `estudianteId` en el cuerpo o en los filtros no cambia el propietario. Las cuentas sin perfil estudiantil vinculado reciben `403`. Las rutas de administración de perfiles estudiantiles requieren rol administrador; el estudiante consulta su perfil y cambia su foto con las rutas `/perfil`.

Los registros históricos de horarios, tareas, apuntes, calificaciones y evaluaciones no tienen propietario conocido. La migración deja los registros existentes con `estudianteId` vacío, así que no aparecen en las listas personales. No se eliminan ni se asignan automáticamente. El servidor ejecuta `db.sync()` al iniciar: crea tablas ausentes, pero no modifica tablas existentes. La migración `npm run migrar:propiedad-academica` agrega el propietario nullable a las tablas existentes de tareas, calificaciones, horarios y evaluaciones, y amplía los campos de horario conservando los valores actuales. Los cambios de esquema deben aplicarse mediante una migración revisada; no uses `alter: true` automáticamente en cada arranque.

Las calificaciones y evaluaciones personales requieren matrícula en la misma asignatura y período. El estudiante puede crear, consultar y modificar sus propias evaluaciones; las evaluaciones administrativas sin `estudianteId` siguen siendo compartidas y solo el administrador puede gestionarlas. `matriculas.periodo` es el ID entero de `periodos.id`; el estado aceptado es `encurso` (sin espacio).

Los valores de tipo de calificación/evaluación incluyen `Practica` y `Exposicion` (sin tilde); tipos de archivo/evento mantienen sus valores acentuados definidos por esos modelos. Los nombres de campos existentes como `periodoquecursa` y `fechainicio` se conservan para no romper el contrato API.

Para consultar el perfil autenticado usa `GET /api/estudiantes/perfil`. Para subir o reemplazar su foto, envía `PUT /api/estudiantes/perfil/imagen` como `multipart/form-data` con el campo `imagen` (JPEG/PNG, máximo 5 MB). La respuesta incluye `imagenUrl`; las imágenes se sirven bajo `/api/imagenes/`.

Los endpoints de horarios (`/api/horarios/...`) y tareas (`/api/tareas/...`) están declarados en la documentación Swagger del servidor.

Las operaciones CRUD de tareas y apuntes usan transacciones Sequelize; las escrituras bloquean el registro mientras se actualiza o elimina. Para crear varias asignaturas de forma atómica, usa `POST /api/asignaturas/guardar-varias` con `{ "carreraId": 1, "asignaturas": [{ "codigo": "...", "nombre": "...", "unidadesValorativas": 3 }] }`. También se puede especificar `carreraId` en cada elemento. Si falla alguna fila, se revierte todo el lote.