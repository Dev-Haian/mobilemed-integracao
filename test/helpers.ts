import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';


/** Sobe a aplicação completa com um banco em memória novo, isolando cada teste. */
export async function criarApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  setupApp(app);
  await app.init();
  return app;
}

export const pedido = (over: Record<string, unknown> = {}) => ({
  CodigoPedido: 616,
  NomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  DataNascimento: '19970601',
  Sexo: 'M',
  CodUnidade: 104,
  Exames: [{ CodigoItemPedido: 930, AccessionNumber: '930', Modalidade: 'CR', NomeProcedimento: 'RX ANTEBRACO ESQUERDO' }],
  ...over,
});

export const documento = (over: Record<string, unknown> = {}) => ({
  CodigoDocumento: 251,
  CodigoPedido: 616,
  NomeDocumento: 'PEDIDO',
  Documento: Buffer.from('pedido medico escaneado').toString('base64'),
  ...over,
});

export const exame = (over: Record<string, unknown> = {}) => ({
  AccessionNumber: '930',
  NomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  Modalidade: 'CR',
  Status: 'NOVO',
  ...over,
});
