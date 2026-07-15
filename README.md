# AWS SAM + TypeScript Boilerplate

Base para crear microservicios en AWS Lambda usando AWS SAM, TypeScript y esbuild, sin depender de Serverless Framework.

El proyecto incluye tres ejemplos funcionales:

| Método | Ruta            | Función              | Entrada              |
| ------ | --------------- | -------------------- | -------------------- |
| `GET`  | `/health`       | `ApiFunction`        | Sin parámetros       |
| `POST` | `/users`        | `CreateUserFunction` | JSON mediante `body` |
| `GET`  | `/users/search` | `SearchUserFunction` | Query params         |

## Stack fijado

- AWS SAM CLI: `1.163.0` o superior compatible.
- AWS Lambda runtime: `nodejs24.x`.
- Node.js local: `24.18.0` LTS.
- npm: `11.16.0` o superior compatible.
- TypeScript: `7.0.2`.
- esbuild: `0.28.1`.
- API Gateway: HTTP API v2.
- Docker para ejecutar Lambda localmente.

El proyecto no instala `aws-sdk` ni paquetes `@aws-sdk/*`.

Instala únicamente los clientes modulares de AWS que realmente necesite cada microservicio.

## Requisitos

Antes de trabajar con el proyecto debes tener instalado:

- Node.js 24.
- npm 11 o superior.
- AWS SAM CLI.
- Docker.
- AWS CLI v2 únicamente para despliegues en AWS.

Verifica las herramientas:

```bash
node --version
npm --version
sam --version
docker --version
docker compose version
```

Verifica que Docker esté ejecutándose:

```bash
docker info >/dev/null 2>&1 \
  && echo "Docker está funcionando" \
  || echo "Docker no está funcionando"
```

Consulta todas las versiones utilizadas por el proyecto:

```bash
npm run versions
```

Salida esperada aproximada:

```text
v24.18.0
11.16.0
SAM CLI, version 1.163.0
Version 7.0.2
0.28.1
```

## Preparar el proyecto

Si utilizas NVM:

```bash
nvm use
```

El proyecto contiene un archivo `.nvmrc` con la versión esperada de Node.js.

Instala las dependencias:

```bash
npm install
```

## Validar el proyecto

Valida los tipos de TypeScript:

```bash
npm run typecheck
```

Valida la plantilla de AWS SAM:

```bash
npm run validate
```

Salida esperada:

```text
template.yaml is a valid SAM Template
```

## Compilar

Ejecuta:

```bash
npm run build
```

Este comando ejecuta:

```bash
npm run typecheck
sam build
```

SAM compila cada función TypeScript por separado mediante esbuild y genera los artefactos dentro de:

```text
.aws-sam/build/
```

Artefactos generados actualmente:

```text
.aws-sam/build/ApiFunction/handler.js
.aws-sam/build/ApiFunction/handler.js.map
.aws-sam/build/CreateUserFunction/createUser.js
.aws-sam/build/CreateUserFunction/createUser.js.map
.aws-sam/build/SearchUserFunction/searchUser.js
.aws-sam/build/SearchUserFunction/searchUser.js.map
.aws-sam/build/template.yaml
```

Salida esperada:

```text
Build Succeeded
```

Puedes revisar los archivos generados con:

```bash
find .aws-sam/build -maxdepth 2 -type f | sort
```

## Ejecutar localmente

El proyecto utiliza Docker para levantar contenedores que emulan el runtime de AWS Lambda.

Ejecuta:

```bash
npm run local
```

El script inicia SAM enlazado a todas las interfaces de red:

```bash
sam local start-api \
  --host 0.0.0.0 \
  --env-vars env.local.json \
  --warm-containers EAGER
```

SAM debe montar las rutas:

```text
GET  /health
POST /users
GET  /users/search
```

Salida aproximada:

```text
Mounting ApiFunction at http://127.0.0.1:3000/health [GET]
Mounting CreateUserFunction at http://127.0.0.1:3000/users [POST]
Mounting SearchUserFunction at http://127.0.0.1:3000/users/search [GET]
```

Mantén esa terminal abierta mientras pruebas el microservicio.

## Probar desde el mismo servidor

### Health check

```bash
curl -i http://localhost:3000/health
```

También puedes formatear la respuesta con `jq`:

```bash
curl -s http://localhost:3000/health | jq
```

Respuesta esperada:

```json
{
  "ok": true,
  "service": "aws-sam-typescript-microservice",
  "environment": "local",
  "requestId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "routeKey": "GET /health",
  "timestamp": "2026-07-15T03:55:09.264Z"
}
```

La respuesta HTTP debe ser:

```text
HTTP/1.1 200 OK
```

### Endpoint con JSON en el body

Ruta:

```text
POST /users
```

Ejecuta:

```bash
curl -i \
  -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }'
```

Respuesta esperada:

```text
HTTP/1.1 201 CREATED
```

```json
{
  "ok": true,
  "message": "Datos recibidos correctamente",
  "requestId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "data": {
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }
}
```

Los tres campos son obligatorios:

```json
{
  "name": "string",
  "email": "string",
  "age": "number"
}
```

Ejemplo de body inválido:

```bash
curl -i \
  -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Andrés"
  }'
```

Debe responder con:

```text
HTTP/1.1 400 BAD REQUEST
```

### Endpoint con query params

Ruta:

```text
GET /users/search
```

Ejecuta:

```bash
curl -i --get \
  "http://localhost:3000/users/search" \
  --data-urlencode "name=Andrés" \
  --data-urlencode "email=andres@example.com" \
  --data-urlencode "age=30"
```

`--data-urlencode` codifica correctamente caracteres especiales, espacios, tildes y símbolos como `@`.

La URL resultante equivale a:

```text
http://localhost:3000/users/search?name=Andrés&email=andres@example.com&age=30
```

Respuesta esperada:

```text
HTTP/1.1 200 OK
```

```json
{
  "ok": true,
  "message": "Query params recibidos correctamente",
  "requestId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "data": {
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }
}
```

Los query params obligatorios son:

```text
name
email
age
```

`age` debe ser un número entero mayor o igual a cero.

Ejemplo inválido:

```bash
curl -i --get \
  "http://localhost:3000/users/search" \
  --data-urlencode "name=Andrés" \
  --data-urlencode "email=andres@example.com"
```

Debe responder con:

```text
HTTP/1.1 400 BAD REQUEST
```

## Header `Server: Werkzeug`

En las respuestas locales puedes ver:

```text
Server: Werkzeug
```

Esto es normal.

Werkzeug es el servidor HTTP utilizado internamente por SAM CLI para simular API Gateway.

Las funciones Lambda continúan ejecutándose dentro de contenedores con el runtime Node.js 24.

## Probar desde otro equipo de la red local

El script `npm run local` utiliza:

```text
--host 0.0.0.0
```

Esto permite acceder al microservicio desde otros dispositivos de la red local.

### Health check

```bash
curl -i http://hp15da0011la.local:3000/health
```

### POST con body

```bash
curl -i \
  -X POST http://hp15da0011la.local:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }'
```

### GET con query params

```bash
curl -i --get \
  "http://hp15da0011la.local:3000/users/search" \
  --data-urlencode "name=Andrés" \
  --data-urlencode "email=andres@example.com" \
  --data-urlencode "age=30"
```

También puedes abrir el health check en el navegador:

```text
http://hp15da0011la.local:3000/health
```

Si funciona mediante `localhost` pero no desde otro equipo, revisa:

- Que SAM haya iniciado con `--host 0.0.0.0`.
- Que ambos equipos estén conectados a la misma red.
- Que el puerto `3000` no esté bloqueado por el firewall.
- Que `hp15da0011la.local` resuelva correctamente.
- Que Docker esté ejecutándose en el servidor.

## Aplicar cambios en TypeScript

Los handlers actuales están en:

```text
src/handler.ts
src/createUser.ts
src/searchUser.ts
```

Después de modificar cualquier archivo TypeScript ejecuta:

```bash
npm run build
```

No necesitas detener `npm run local`.

SAM seguirá ejecutándose y utilizará los nuevos artefactos generados dentro de:

```text
.aws-sam/build/
```

Después vuelve a probar el endpoint correspondiente.

Ejemplo:

```bash
npm run build
curl -i http://localhost:3000/health
```

## Aplicar cambios en `template.yaml`

Si agregas, eliminas o modificas una función o ruta dentro de:

```text
template.yaml
```

debes:

1. Validar.
2. Compilar.
3. Reiniciar SAM.

```bash
npm run validate
npm run build
```

Después detén SAM:

```text
CTRL+C
```

Y vuelve a iniciarlo:

```bash
npm run local
```

Resumen:

- Cambios en `src/*.ts`: ejecutar `npm run build`.
- Cambios en `template.yaml`: ejecutar `npm run validate`, `npm run build` y reiniciar `npm run local`.

## Invocación directa de la función

Para ejecutar `ApiFunction` sin pasar por API Gateway:

```bash
npm run invoke
```

Este comando utiliza el evento:

```text
events/http-api.json
```

y las variables locales:

```text
env.local.json
```

El script actual invoca:

```text
ApiFunction
```

Para invocar otra función manualmente puedes ejecutar:

```bash
sam local invoke CreateUserFunction \
  --event events/create-user.json \
  --env-vars env.local.json
```

O:

```bash
sam local invoke SearchUserFunction \
  --event events/search-user.json \
  --env-vars env.local.json
```

Para esas invocaciones debes crear previamente los archivos de evento correspondientes.

## Variables de entorno locales

Las variables locales están definidas en:

```text
env.local.json
```

Ejemplo:

```json
{
  "ApiFunction": {
    "APP_ENV": "local"
  },
  "CreateUserFunction": {
    "APP_ENV": "local"
  },
  "SearchUserFunction": {
    "APP_ENV": "local"
  }
}
```

Cada clave debe coincidir con el nombre lógico de una función declarada en `template.yaml`.

Los nombres actuales son:

```text
ApiFunction
CreateUserFunction
SearchUserFunction
```

No guardes credenciales, claves privadas, tokens ni secretos reales dentro de este archivo.

## Flujo habitual de desarrollo

Primera ejecución:

```bash
nvm use
npm install
npm run validate
npm run build
npm run local
```

Después de modificar código TypeScript:

```bash
npm run build
```

Prueba las rutas:

```bash
curl -i http://localhost:3000/health
```

```bash
curl -i \
  -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Andrés",
    "email": "andres@example.com",
    "age": 30
  }'
```

```bash
curl -i --get \
  "http://localhost:3000/users/search" \
  --data-urlencode "name=Andrés" \
  --data-urlencode "email=andres@example.com" \
  --data-urlencode "age=30"
```

Desde otro equipo de la red sustituye `localhost` por:

```text
hp15da0011la.local
```

## Funciones actuales

### `ApiFunction`

Archivo:

```text
src/handler.ts
```

Ruta:

```text
GET /health
```

Handler configurado:

```yaml
Handler: src/handler.handler
```

Entrada principal:

```ts
event.routeKey;
```

### `CreateUserFunction`

Archivo:

```text
src/createUser.ts
```

Ruta:

```text
POST /users
```

Handler configurado:

```yaml
Handler: src/createUser.handler
```

Entrada principal:

```ts
event.body;
```

El body llega como texto JSON y debe convertirse con:

```ts
JSON.parse(event.body);
```

### `SearchUserFunction`

Archivo:

```text
src/searchUser.ts
```

Ruta:

```text
GET /users/search
```

Handler configurado:

```yaml
Handler: src/searchUser.handler
```

Entrada principal:

```ts
event.queryStringParameters;
```

Los query params siempre llegan inicialmente como strings.

## Añadir una función nueva

Cada endpoint puede tener su propia función Lambda independiente.

Por ejemplo, para crear:

```text
DELETE /users/{id}
```

crea:

```text
src/deleteUser.ts
```

Luego agrega una función dentro de `Resources:` en `template.yaml`:

```yaml
DeleteUserFunction:
  Type: AWS::Serverless::Function
  Properties:
    CodeUri: .
    Handler: src/deleteUser.handler
    Description: Elimina un usuario por ID.
    Events:
      DeleteUserEndpoint:
        Type: HttpApi
        Properties:
          ApiId: !Ref HttpApi
          Path: /users/{id}
          Method: DELETE
  Metadata:
    BuildMethod: esbuild
    BuildProperties:
      EntryPoints:
        - src/deleteUser.ts
      Bundle: true
      Minify: true
      Sourcemap: true
      SourcesContent: false
      Target: node24
      Format: cjs
      Platform: node
```

Después ejecuta:

```bash
npm run validate
npm run build
```

Como modificaste `template.yaml`, reinicia SAM:

```bash
npm run local
```

## Recibir datos mediante body

Para recibir JSON mediante `POST`, `PUT` o `PATCH`:

```ts
import type { APIGatewayProxyHandlerV2 } from "aws-lambda";

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  if (!event.body) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        ok: false,
        message: "El body es obligatorio",
      }),
    };
  }

  const body = JSON.parse(event.body);

  return {
    statusCode: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      ok: true,
      data: body,
    }),
  };
};
```

El body HTTP llega como `string`.

No confíes directamente en los tipos recibidos. Valida siempre los campos antes de utilizarlos.

## Recibir datos mediante query params

Para leer query params:

```ts
import type { APIGatewayProxyHandlerV2 } from "aws-lambda";

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  const query = event.queryStringParameters ?? {};

  const name = query.name;
  const age = query.age ? Number(query.age) : undefined;

  return {
    statusCode: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      ok: true,
      data: {
        name,
        age,
      },
    }),
  };
};
```

Todos los query params llegan como:

```ts
string | undefined;
```

Debes convertir manualmente números, booleanos, fechas o arreglos.

## Recibir parámetros de ruta

Para una ruta como:

```text
GET /users/{id}
```

el valor se obtiene desde:

```ts
event.pathParameters;
```

Ejemplo:

```ts
const id = event.pathParameters?.id;
```

## Primer despliegue

Antes de desplegar debes tener AWS CLI configurado con credenciales válidas.

Ejecuta:

```bash
npm run deploy:guided
```

SAM solicitará información como:

- Nombre del stack.
- Región AWS.
- Parámetros.
- Confirmación antes del despliegue.
- Creación o selección del bucket de artefactos.

SAM creará:

```text
samconfig.toml
```

Este archivo almacena la configuración seleccionada para futuros despliegues.

El archivo real está ignorado por Git para evitar compartir perfiles o configuraciones locales.

## Despliegues posteriores

Después del primer despliegue guiado:

```bash
npm run deploy
```

Para sincronizar cambios durante desarrollo en AWS:

```bash
npm run sync
```

Para eliminar el stack desplegado:

```bash
npm run delete
```

## Usar la configuración de ejemplo

El proyecto incluye:

```text
samconfig.example.toml
```

Puedes copiarlo:

```bash
cp samconfig.example.toml samconfig.toml
```

Después revisa sus valores y ejecuta:

```bash
npm run deploy
```

## Añadir un cliente AWS

Instala solamente el cliente modular necesario.

DynamoDB:

```bash
npm install @aws-sdk/client-dynamodb
```

Amazon S3:

```bash
npm install @aws-sdk/client-s3
```

Amazon Connect:

```bash
npm install @aws-sdk/client-connect
```

No instales el paquete monolítico `aws-sdk` v2 en proyectos nuevos, ya esta descontinuado.

## Comandos disponibles

```bash
npm run versions
npm run typecheck
npm run validate
npm run build
npm run build:container
npm run local
npm run invoke
npm run deploy:guided
npm run deploy
npm run sync
npm run delete
```

## Estructura principal

```text
.
├── events/
│   └── http-api.json
├── src/
│   ├── createUser.ts
│   ├── handler.ts
│   └── searchUser.ts
├── .node-version
├── .nvmrc
├── env.local.json
├── package-lock.json
├── package.json
├── README.md
├── samconfig.example.toml
├── template.yaml
└── tsconfig.json
```

## Rutas actuales

```text
GET  http://localhost:3000/health
POST http://localhost:3000/users
GET  http://localhost:3000/users/search
```

Desde otro equipo de la red local:

```text
GET  http://hp15da0011la.local:3000/health
POST http://hp15da0011la.local:3000/users
GET  http://hp15da0011la.local:3000/users/search
```
