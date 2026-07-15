import type { APIGatewayProxyHandlerV2 } from "aws-lambda";

const jsonResponse = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  },
  body: JSON.stringify(body),
});

export const handler: APIGatewayProxyHandlerV2 = async (event, context) => {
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
      message: "El query param age debe ser un número entero mayor o igual a 0",
    });
  }

  return jsonResponse(200, {
    ok: true,
    message: "Query params recibidos correctamente",
    requestId: context.awsRequestId,
    data: {
      name,
      email,
      age,
    },
  });
};