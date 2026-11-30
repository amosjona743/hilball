import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { WsAdapter } from "@nestjs/platform-ws";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { loadConfig } from "@hilball/configuration";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  app.useWebSocketAdapter(new WsAdapter(app));

  const config = loadConfig();
  app.enableCors({
    origin: [
      config.playerWebOrigin,
      config.adminWebOrigin,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3002",
      "http://127.0.0.1:3002",
    ],
    credentials: true,
  });

  const swagger = new DocumentBuilder()
    .setTitle("HILBALL API")
    .setDescription(
      "HILBALL HTTP API + authenticated WS round sync (/rounds/sync). " +
        "Auth uses short-lived JWT access tokens + opaque refresh tokens " +
        "(hashed in sessions). Admin auth is separate with RBAC. " +
        "FREE DEMO / VIRTUAL CREDITS only — real-money and payments remain disabled.",
    )
    .setVersion("0.4.0")
    .addBearerAuth()
    .addTag("auth")
    .addTag("rounds")
    .addTag("wallet")
    .addTag("bets")
    .addTag("history")
    .addTag("admin")
    .addTag("responsible-gaming")
    .addTag("payments")
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup("docs", app, document);

  const port = config.apiPort;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`HILBALL API listening on http://0.0.0.0:${port}`);
  // eslint-disable-next-line no-console
  console.log(`OpenAPI docs at http://0.0.0.0:${port}/docs`);
  // eslint-disable-next-line no-console
  console.log(`Round sync WS at ws://0.0.0.0:${port}/rounds/sync?access_token=…`);
}

void bootstrap();
