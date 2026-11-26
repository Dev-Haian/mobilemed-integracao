import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { databaseConfig } from './common/database.config';
import { DocumentosController } from './documentos/documentos.controller';
import { DocumentosService } from './documentos/documentos.service';
import { ExamesController } from './exames/exames.controller';
import { ExamesService } from './exames/exames.service';
import { VinculacaoService } from './integracao/vinculacao.service';
import { PedidosController } from './pedidos/pedidos.controller';
import { PedidosService } from './pedidos/pedidos.service';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        // Logs estruturados em JSON. LOG_PRETTY=true deixa legível no terminal durante o desenvolvimento.
        transport: process.env.LOG_PRETTY === 'true' ? { target: 'pino-pretty' } : undefined,
        // Nunca loga o corpo da requisição: contém dados de paciente e documentos (LGPD).
        serializers: { req: (req) => ({ id: req.id, method: req.method, url: req.url }) },
        autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/docs') },
      },
    }),
    TypeOrmModule.forRootAsync({ useFactory: databaseConfig }),
  ],
  controllers: [PedidosController, DocumentosController, ExamesController],
  providers: [PedidosService, DocumentosService, ExamesService, VinculacaoService],
})
export class AppModule {}
