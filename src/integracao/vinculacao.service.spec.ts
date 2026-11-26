import { EntityManager } from 'typeorm';
import { Documento } from '../documentos/documento.entity';
import { Exame } from '../exames/exame.entity';
import { Pedido } from '../pedidos/pedido.entity';
import { VinculacaoService } from './vinculacao.service';

/** Testes unitários da regra de vinculação, sem banco: o EntityManager é simulado. */
describe('VinculacaoService', () => {
  const service = new VinculacaoService();

  const pedido = (integrado: boolean) =>
    ({ codigoPedido: 616, integrado, exames: [{ accessionNumber: '930' }] }) as unknown as Pedido;

  const manager = (opts: { pedido?: Pedido | null; exames?: Partial<Exame>[]; documentos?: Partial<Documento>[] }) =>
    ({
      findOne: jest.fn().mockResolvedValue(opts.pedido ?? null),
      count: jest.fn().mockResolvedValue((opts.exames ?? []).length),
      find: jest.fn((entity) => Promise.resolve(entity === Exame ? opts.exames ?? [] : opts.documentos ?? [])),
      save: jest.fn((e) => Promise.resolve(e)),
    }) as unknown as EntityManager & { save: jest.Mock };

  it('pedido sem exame recebido não está integrado', async () => {
    expect(await service.existeExameParaPedido(manager({ exames: [] }), pedido(false))).toBe(false);
  });

  it('pedido com exame recebido está integrado', async () => {
    expect(await service.existeExameParaPedido(manager({ exames: [{ accessionNumber: '930' }] }), pedido(false))).toBe(true);
  });

  it('não vincula documentos se o pedido não está integrado', async () => {
    const m = manager({ pedido: pedido(false), documentos: [{ exames: [], integrado: false }] });
    expect(await service.vincularDocumentosDoPedido(m, 616)).toBe(0);
    expect(m.save).not.toHaveBeenCalled();
  });

  it('vincula documento pendente e marca como integrado', async () => {
    const doc = { codigoDocumento: 251, exames: [], integrado: false } as unknown as Documento;
    const m = manager({ pedido: pedido(true), exames: [{ accessionNumber: '930' }], documentos: [doc] });

    expect(await service.vincularDocumentosDoPedido(m, 616)).toBe(1);
    expect(doc.integrado).toBe(true);
    expect(doc.exames.map((e) => e.accessionNumber)).toEqual(['930']);
  });

  it('é idempotente: não duplica vínculo já existente', async () => {
    const doc = { codigoDocumento: 251, exames: [{ accessionNumber: '930' }], integrado: true } as unknown as Documento;
    const m = manager({ pedido: pedido(true), exames: [{ accessionNumber: '930' }], documentos: [doc] });

    expect(await service.vincularDocumentosDoPedido(m, 616)).toBe(0);
    expect(m.save).not.toHaveBeenCalled();
  });
});
