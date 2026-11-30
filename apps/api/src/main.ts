import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { loadConfig } from "@hilball/configuration";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  const config = loadConfig();
  app.enableCors({
    origin: [config.playerWebOrigin, "http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
  });

  const swagger = new DocumentBuilder()
    .setTitle("HILBALL API")
    .setDescription(
      "HILBALL HTTP API. Auth uses short-lived JWT access tokens + opaque refresh tokens " +
        "(hashed in sessions). Real-money wagering remains disabled.",
    )
    .setVersion("0.3.0")
    .addBearerAuth()
    .addTag("auth")
    .addTag("rounds")
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup("docs", app, document);

  const port = config.apiPort;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`HILBALL API listening on http://0.0.0.0:${port}`);
  // eslint-disable-next-line no-console
  console.log(`OpenAPI docs at http://0.0.0.0:${port}/docs`);
}

void bootstrap();
