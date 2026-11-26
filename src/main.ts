import { json } from 'express';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.use(json({ limit: '10mb' })); // documentos em base64 podem ser grandes
  setupApp(app);

  const config = new DocumentBuilder()
    .setTitle('Integração de Pedidos e Documentos')
    .setDescription('Relaciona pedidos médicos, documentos e exames (DICOM) pelo AccessionNumber.')
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  app.get(Logger).log(`API rodando na porta ${port} · Swagger em /docs`);
}
bootstrap();
