import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyHandlerV2,
} from "aws-lambda";

type CreateUserBody = {
  name: string;
  email: string;
  age: number;
};

const SERVICE_NAME = "aws-sam-typescript-microservice";

const jsonResponse = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  },
  body: JSON.stringify(body),
});

const health = (
  event: APIGatewayProxyEventV2,
  requestId: string,
) => {
  return jsonResponse(200, {
    ok: true,
    service: SERVICE_NAME,
    environment: process.env.APP_ENV ?? "local",
    requestId,
    routeKey: event.routeKey,
    timestamp: new Date().toISOString(),
  });
};

const createUser = (
  event: APIGatewayProxyEventV2,
  requestId: string,
) => {
  if (!event.body) {
    return jsonResponse(400, {
      ok: false,
      message: "El body es obligatorio",
    });
  }

  let parsedBody: unknown;

  try {
    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : event.body;

    parsedBody = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, {
      ok: false,
      message: "El body debe contener un JSON válido",
    });
  }

  if (
    typeof parsedBody !== "object" ||
    parsedBody === null ||
    Array.isArray(parsedBody)
  ) {
    return jsonResponse(400, {
      ok: false,
      message: "El body debe ser un objeto JSON",
    });
  }

  const { name, email, age } = parsedBody as Record<string, unknown>;

  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    typeof email !== "string" ||
    email.trim().length === 0 ||
    typeof age !== "number" ||
    !Number.isFinite(age)
  ) {
    return jsonResponse(400, {
      ok: false,
      message: "Los campos name, email y age son obligatorios",
      expectedBody: {
        name: "string",
        email: "string",
        age: "number",
      },
    });
  }

  const data: CreateUserBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    age,
  };

  return jsonResponse(201, {
    ok: true,
    message: "Datos recibidos correctamente",
    requestId,
    data,
  });
};

const searchUser = (
  event: APIGatewayProxyEventV2,
  requestId: string,
) => {
  const query = event.queryStringParameters ?? {};

  const name = query.name?.trim();
  const email = query.email?.trim().toLowerCase();
  const rawAge = query.age?.trim();

  if (!name || !email || !rawAge) {
    return jsonResponse(400, {
      ok: false,
      message: "Los query params name, email y age son obligatorios",
      example:
        "/users/search?name=Andrés&email=andres@example.com&age=30",
    });
  }

  const age = Number(rawAge);

  if (!Number.isInteger(age) || age < 0) {
    return jsonResponse(400, {
      ok: false,
      message:
        "El query param age debe ser un número entero mayor o igual a 0",
    });
  }

  return jsonResponse(200, {
    ok: true,
    message: "Query params recibidos correctamente",
    requestId,
    data: {
      name,
      email,
      age,
    },
  });
};

export const handler: APIGatewayProxyHandlerV2 = async (
  event,
  context,
) => {
  switch (event.routeKey) {
    case "GET /health":
      return health(event, context.awsRequestId);

    case "POST /users":
      return createUser(event, context.awsRequestId);

    case "GET /users/search":
      return searchUser(event, context.awsRequestId);

    default:
      return jsonResponse(404, {
        ok: false,
        message: "Endpoint no encontrado",
        routeKey: event.routeKey,
        path: event.rawPath,
      });
  }
};
