import type { APIGatewayProxyHandlerV2 } from "aws-lambda";

type CreateUserBody = {
  name: string;
  email: string;
  age: number;
};

const jsonResponse = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  },
  body: JSON.stringify(body),
});

export const handler: APIGatewayProxyHandlerV2 = async (event, context) => {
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
    requestId: context.awsRequestId,
    data,
  });
};