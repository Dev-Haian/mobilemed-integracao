import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarApp, documento, exame, pedido } from './helpers';

describe('Integração de pedidos, documentos e exames (casos mínimos do desafio)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    app = await criarApp();
    http = request(app.getHttpServer());
  });
  afterEach(async () => app.close());

  it('1. pedido chega sem exame correspondente: salvo como não integrado', async () => {
    const res = await http.post('/pedidos').send(pedido()).expect(201);
    expect(res.body.Integrado).toBe(false);

    const get = await http.get('/pedidos/616').expect(200);
    expect(get.body.Integrado).toBe(false);
    expect(get.body.Exames).toHaveLength(1);
  });

  it('2. pedido chega e já existe exame com o mesmo AccessionNumber: salvo como integrado', async () => {
    await http.post('/exames').send(exame()).expect(201);
    const res = await http.post('/pedidos').send(pedido()).expect(201);
    expect(res.body.Integrado).toBe(true);
  });

  it('3. documento chega para pedido não integrado: salvo, mas não vinculado', async () => {
    await http.post('/pedidos').send(pedido()).expect(201);
    const res = await http.post('/documentos').send(documento()).expect(201);

    expect(res.body.Integrado).toBe(false);
    expect(res.body.ExamesVinculados).toEqual([]);
  });

  it('4. depois chega o exame: pedido vira integrado e o documento é vinculado', async () => {
    await http.post('/pedidos').send(pedido()).expect(201);
    await http.post('/documentos').send(documento()).expect(201);

    const res = await http.post('/exames').send(exame()).expect(201);
    expect(res.body.PedidosIntegrados).toEqual([616]);
    expect(res.body.Documentos).toEqual([{ CodigoDocumento: 251, CodigoPedido: 616, NomeDocumento: 'PEDIDO' }]);

    expect((await http.get('/pedidos/616')).body.Integrado).toBe(true);
    const docs = (await http.get('/documentos/616')).body;
    expect(docs[0].Integrado).toBe(true);
    expect(docs[0].ExamesVinculados).toEqual(['930']);
  });

  it('5. pedido chega de novo com exame novo: adiciona só o novo, sem duplicar', async () => {
    await http.post('/pedidos').send(pedido()).expect(201);

    const novo = { CodigoItemPedido: 931, AccessionNumber: '931', Modalidade: 'CT', NomeProcedimento: 'TC CRANIO' };
    const antigo = pedido().Exames[0];
    const res = await http.post('/pedidos').send(pedido({ Exames: [antigo, novo] })).expect(200);

    expect(res.body.ExamesAdicionados).toBe(1);
    expect(res.body.ExamesIgnorados).toBe(1);
    expect(res.body.Exames.map((e: { AccessionNumber: string }) => e.AccessionNumber)).toEqual(['930', '931']);
  });

  it('6. documento duplicado: retorna 409 de duplicidade', async () => {
    await http.post('/documentos').send(documento()).expect(201);
    const res = await http.post('/documentos').send(documento()).expect(409);
    expect(res.body.message).toContain('já recebido');
  });
});

describe('Cenários adicionais', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    app = await criarApp();
    http = request(app.getHttpServer());
  });
  afterEach(async () => app.close());

  it('documento chega para pedido já integrado: vinculado na hora', async () => {
    await http.post('/exames').send(exame()).expect(201);
    await http.post('/pedidos').send(pedido()).expect(201);

    const res = await http.post('/documentos').send(documento()).expect(201);
    expect(res.body.Integrado).toBe(true);
    expect(res.body.ExamesVinculados).toEqual(['930']);
  });

  it('documento chega antes do pedido e do exame: fica pendente e é vinculado quando tudo chega', async () => {
    await http.post('/documentos').send(documento()).expect(201);
    await http.post('/exames').send(exame()).expect(201);
    await http.post('/pedidos').send(pedido()).expect(201);

    const docs = (await http.get('/documentos/616')).body;
    expect(docs[0].Integrado).toBe(true);
    expect(docs[0].ExamesVinculados).toEqual(['930']);
  });

  it('mesmo CodigoDocumento em pedidos diferentes não é duplicidade', async () => {
    await http.post('/documentos').send(documento({ CodigoPedido: 616 })).expect(201);
    await http.post('/documentos').send(documento({ CodigoPedido: 617 })).expect(201);
  });

  it('exame reenviado não duplica e responde 200', async () => {
    await http.post('/exames').send(exame()).expect(201);
    await http.post('/exames').send(exame({ Status: 'LAUDADO' })).expect(200);
    expect((await http.get('/exames/930')).body.Status).toBe('LAUDADO');
  });

  it('exame sem pedido correspondente é salvo sem integrar nada', async () => {
    const res = await http.post('/exames').send(exame({ AccessionNumber: '999' })).expect(201);
    expect(res.body.PedidosIntegrados).toEqual([]);
  });

  it('pedido com dois exames vincula o documento aos exames que chegarem', async () => {
    const dois = pedido({
      Exames: [
        { CodigoItemPedido: 930, AccessionNumber: '930', Modalidade: 'CR', NomeProcedimento: 'RX ANTEBRACO ESQUERDO' },
        { CodigoItemPedido: 931, AccessionNumber: '931', Modalidade: 'CR', NomeProcedimento: 'RX ANTEBRACO DIREITO' },
      ],
    });
    await http.post('/pedidos').send(dois).expect(201);
    await http.post('/documentos').send(documento()).expect(201);
    await http.post('/exames').send(exame()).expect(201);
    await http.post('/exames').send(exame({ AccessionNumber: '931' })).expect(201);

    expect((await http.get('/documentos/616')).body[0].ExamesVinculados).toEqual(['930', '931']);
  });

  it('consultas de registro inexistente retornam 404', async () => {
    await http.get('/pedidos/1').expect(404);
    await http.get('/exames/nao-existe').expect(404);
    expect((await http.get('/documentos/1').expect(200)).body).toEqual([]);
  });
});

describe('Validação de entrada', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    app = await criarApp();
    http = request(app.getHttpServer());
  });
  afterAll(async () => app.close());

  it.each([
    ['sem exames', pedido({ Exames: [] })],
    ['exame sem AccessionNumber', pedido({ Exames: [{ CodigoItemPedido: 1, Modalidade: 'CR', NomeProcedimento: 'X' }] })],
    ['data de nascimento fora do formato', pedido({ DataNascimento: '01/06/1997' })],
    ['sexo inválido', pedido({ Sexo: 'X' })],
    ['campo desconhecido', pedido({ Hacker: true })],
  ])('pedido %s retorna 400', async (_caso, body) => {
    const res = await http.post('/pedidos').send(body).expect(400);
    expect(res.body).not.toHaveProperty('stack');
  });

  it('documento com conteúdo fora de base64 retorna 400', async () => {
    await http.post('/documentos').send(documento({ Documento: 'isto não é base64!' })).expect(400);
  });

  it('CodigoPedido não numérico na URL retorna 400', async () => {
    await http.get('/pedidos/abc').expect(400);
  });
});
