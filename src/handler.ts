import type { APIGatewayProxyHandlerV2 } from "aws-lambda";

const SERVICE_NAME = "aws-sam-typescript-microservice";

export const handler: APIGatewayProxyHandlerV2 = async (event, context) => {
  const response = {
    ok: true,
    service: SERVICE_NAME,
    environment: process.env.APP_ENV ?? "local",
    requestId: context.awsRequestId,
    routeKey: event.routeKey,
    timestamp: new Date().toISOString(),
  };

  return {
    statusCode: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    body: JSON.stringify(response),
  };
};
