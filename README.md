# AWS SAM TypeScript Microservice

Boilerplate para construir microservicios serverless con:

- AWS Serverless Application Model.
- AWS Lambda.
- Amazon API Gateway HTTP API.
- Node.js 24.
- TypeScript estricto.
- esbuild.
- CloudFormation.
- AWS X-Ray.

La aplicación utiliza **una sola función Lambda** para atender varios
endpoints HTTP.

## Arquitectura

```text
Cliente HTTP
     |
     v
API Gateway HTTP API
     |
     v
ApiFunction
     |
     +-- GET  /health
     +-- POST /users
     +-- GET  /users/search
```

API Gateway recibe la solicitud y ejecuta `ApiFunction`.

Dentro de `src/handler.ts`, la función revisa `event.routeKey` para
determinar qué operación debe ejecutar:

```text
GET /health
POST /users
GET /users/search
```

Esto permite compartir runtime, configuración, variables de entorno y
dependencias entre varios endpoints sin crear una Lambda independiente
para cada ruta.

## Endpoints

| Método | Ruta            | Descripción                                           |
| ------ | --------------- | ----------------------------------------------------- |
| `GET`  | `/health`       | Comprueba el estado del microservicio.                |
| `POST` | `/users`        | Recibe y valida `name`, `email` y `age`.              |
| `GET`  | `/users/search` | Recibe `name`, `email` y `age` mediante query params. |

Actualmente los endpoints de usuarios solamente validan y devuelven los
datos recibidos. Todavía no persisten información en PostgreSQL.

## Estructura principal

```text
.
├── events/
│   └── http-api.json
├── src/
│   └── handler.ts
├── env.local.json
├── package.json
├── samconfig.example.toml
├── template.yaml
└── tsconfig.json
```

### `src/handler.ts`

Contiene:

- El handler principal de Lambda.
- El enrutamiento mediante `event.routeKey`.
- La validación de body y query params.
- La generación de respuestas HTTP JSON.
- La respuesta `404` para rutas desconocidas.

### `template.yaml`

Define:

- Una API Gateway HTTP API.
- El stage del API.
- Las tres rutas HTTP.
- La integración entre API Gateway y Lambda.
- El permiso para que API Gateway invoque la función.
- Una única función `ApiFunction`.
- Runtime, memoria, timeout, X-Ray y variables de entorno.
- Compilación TypeScript mediante esbuild.

### `env.local.json`

Contiene las variables utilizadas al ejecutar la función con AWS SAM CLI.

Este archivo es únicamente para desarrollo local y no debe contener
credenciales reales de staging o producción.

## Requisitos

Debes tener instalados:

- Node.js 24.
- npm 11 o superior.
- AWS CLI.
- AWS SAM CLI.
- Docker para ejecutar Lambda localmente con AWS SAM CLI.

Verifica las versiones:

```bash
npm run versions
```

## Instalación

Instala las dependencias desde la raíz del proyecto:

```bash
npm install
```

## Configuración de SAM

Copia el archivo de ejemplo:

```bash
cp samconfig.example.toml samconfig.toml
```

Ajusta en `samconfig.toml`:

- Nombre del stack.
- Región AWS.
- Ambiente.
- Parámetros de despliegue.
- Variables de conexión a la base de datos cuando sean necesarias.

No guardes contraseñas reales en Git.

Para staging y producción, las credenciales deberían administrarse con
AWS Secrets Manager o Systems Manager Parameter Store.

## Validar el proyecto

Valida la plantilla SAM y CloudFormation:

```bash
npm run validate
```

Resultado esperado:

```text
template.yaml is a valid SAM Template
```

## Compilar

Ejecuta TypeScript y construye la aplicación SAM:

```bash
npm run build
```

Este comando ejecuta:

```text
tsc --noEmit
sam build
```

Los artefactos compilados se generan dentro de:

```text
.aws-sam/build/
```

Debe aparecer solamente una función compilada:

```text
ApiFunction
```

## Ejecutar localmente

Primero compila:

```bash
npm run build
```

Luego inicia API Gateway local:

```bash
npm run local
```

AWS SAM CLI utiliza Docker para crear el contenedor del runtime de Lambda.

La API queda disponible normalmente en:

```text
http://127.0.0.1:3000
```

Las rutas locales no llevan el nombre del stage.

## Probar los endpoints

### Estado del microservicio

```bash
curl -i \
  http://127.0.0.1:3000/health
```

Debe responder con estado `200`.

### Crear usuario

```bash
curl -i \
  -X POST \
  http://127.0.0.1:3000/users \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }'
```

Debe responder con estado `201`.

Ejemplo de body inválido:

```bash
curl -i \
  -X POST \
  http://127.0.0.1:3000/users \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "",
    "email": "andres@example.com"
  }'
```

Debe responder con estado `400`.

### Buscar usuario

```bash
curl -i -G \
  http://127.0.0.1:3000/users/search \
  --data-urlencode 'name=Andrés' \
  --data-urlencode 'email=andres@example.com' \
  --data-urlencode 'age=30'
```

Debe responder con estado `200`.

Los tres query params son obligatorios.

## Invocar Lambda directamente

Para invocar `ApiFunction` sin iniciar el servidor HTTP local:

```bash
npm run invoke
```

El comando utiliza:

```text
events/http-api.json
env.local.json
```

El evento incluido representa:

```text
GET /health
```

## Despliegue en AWS

Para realizar el primer despliegue guiado:

```bash
npm run deploy:guided
```

SAM solicitará información como:

- Nombre del stack.
- Región.
- Parámetros del template.
- Bucket de artefactos.
- Permisos para crear roles IAM.
- Confirmación del changeset.

Después del despliegue, CloudFormation mostrará:

```text
ApiUrl
ApiFunctionArn
```

La URL desplegada incluye el stage:

```text
https://API_ID.execute-api.REGION.amazonaws.com/dev
```

Por ejemplo:

```text
https://API_ID.execute-api.REGION.amazonaws.com/dev/health
https://API_ID.execute-api.REGION.amazonaws.com/dev/users
https://API_ID.execute-api.REGION.amazonaws.com/dev/users/search
```

## Sincronización durante desarrollo

Para observar cambios locales y sincronizarlos con AWS:

```bash
npm run sync
```

Este comando utiliza:

```bash
sam sync --watch
```

No debe usarse como reemplazo de un pipeline formal de producción.

## Despliegue en Floci

El proyecto incluye un script para desplegar contra Floci:

```bash
npm run deploy:floci
```

Floci debe estar ejecutándose en:

```text
http://localhost:4566
```

El comando utiliza el perfil AWS:

```text
floci
```

Para eliminar el stack de Floci:

```bash
npm run delete:floci
```

## Scripts disponibles

| Script                    | Descripción                                            |
| ------------------------- | ------------------------------------------------------ |
| `npm run typecheck`       | Comprueba TypeScript sin generar archivos JavaScript.  |
| `npm run validate`        | Valida `template.yaml`.                                |
| `npm run build`           | Ejecuta TypeScript y `sam build`.                      |
| `npm run build:container` | Compila utilizando un contenedor de SAM.               |
| `npm run local`           | Inicia API Gateway local.                              |
| `npm run invoke`          | Invoca directamente `ApiFunction`.                     |
| `npm run deploy:guided`   | Inicia el despliegue guiado.                           |
| `npm run sync`            | Sincroniza cambios con AWS.                            |
| `npm run deploy:floci`    | Despliega contra Floci.                                |
| `npm run delete:floci`    | Elimina el stack desplegado en Floci.                  |
| `npm run versions`        | Muestra las versiones de las herramientas principales. |

## Variables de entorno

La función recibe actualmente:

| Variable                   | Uso                              |
| -------------------------- | -------------------------------- |
| `APP_ENV`                  | Ambiente de ejecución.           |
| `DB_HOST`                  | Host de PostgreSQL.              |
| `DB_PORT`                  | Puerto de PostgreSQL.            |
| `DB_USER`                  | Usuario de PostgreSQL.           |
| `DB_PASSWORD`              | Contraseña de PostgreSQL.        |
| `DB_NAME`                  | Nombre de la base de datos.      |
| `DB_SSL`                   | Activa o desactiva SSL.          |
| `DB_SCHEMA`                | Esquema de PostgreSQL.           |
| `DB_LOGGING`               | Activa logs de consultas.        |
| `DB_POOL_MAX`              | Máximo de conexiones del pool.   |
| `DB_CONNECTION_TIMEOUT_MS` | Timeout de conexión.             |
| `DB_IDLE_TIMEOUT_MS`       | Timeout de conexiones inactivas. |

Aunque estas variables ya están preparadas, el handler de ejemplo todavía
no abre conexiones a la base de datos.

## Respuestas HTTP

La Lambda devuelve respuestas compatibles con API Gateway HTTP API payload
format `2.0`:

```json
{
  "statusCode": 200,
  "headers": {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  },
  "body": "{\"ok\":true}"
}
```

Estados utilizados:

| Estado | Significado                        |
| ------ | ---------------------------------- |
| `200`  | Solicitud procesada correctamente. |
| `201`  | Datos recibidos correctamente.     |
| `400`  | Body o query params inválidos.     |
| `404`  | Ruta no reconocida por el handler. |

## Limitaciones actuales

Este repositorio es una base de desarrollo. Actualmente:

- No persiste usuarios en Bases de datos.
- No implementa autenticación ni autorización.
- No tiene OpenAPI o Swagger.
- No tiene pruebas unitarias.
- No aplica rate limiting.
- No implementa observabilidad estructurada adicional a X-Ray.
- Los datos de usuarios son únicamente ejemplos.

Antes de utilizarlo en producción deben agregarse validaciones propias del
dominio, IAM de mínimo privilegio, secretos administrados, logs
estructurados, pruebas y controles de seguridad.
