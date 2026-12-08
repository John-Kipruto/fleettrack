import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import { NestFactory } from "@nestjs/core";
import { Api } from "./api";
import { attachLive } from "./live";
import { secret } from "./common";
@Module({ controllers: [Api] })
class AppModule {}
async function main() {
  secret();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "512kb" });
  app.setGlobalPrefix("api");
  app.getHttpAdapter().getInstance().disable("x-powered-by");
  app.enableCors({
    origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
  });
  await app.listen(3001, "0.0.0.0");
  await attachLive(app.getHttpServer());
}
void main();
