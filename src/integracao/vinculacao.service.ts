import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { Documento } from '../documentos/documento.entity';
import { Exame } from '../exames/exame.entity';
import { Pedido } from '../pedidos/pedido.entity';

/**
 * Regras de integração compartilhadas pelos três fluxos de entrada (pedido, documento e exame).
 * Concentrar aqui evita duplicar a mesma regra em três serviços e garante que,
 * seja qual for a ordem de chegada das informações, o resultado final é o mesmo.
 */
@Injectable()
export class VinculacaoService {
  private readonly logger = new Logger(VinculacaoService.name);

  /** Um pedido está integrado quando ao menos um dos seus AccessionNumbers já chegou como exame. */
  async existeExameParaPedido(manager: EntityManager, pedido: Pedido): Promise<boolean> {
    const accessions = pedido.exames.map((e) => e.accessionNumber);
    if (accessions.length === 0) return false;
    const total = await manager.count(Exame, { where: { accessionNumber: In(accessions) } });
    return total > 0;
  }

  /**
   * Vincula todos os documentos do pedido aos exames que já chegaram para ele.
   * É idempotente: pode ser chamado várias vezes sem duplicar vínculos.
   */
  async vincularDocumentosDoPedido(manager: EntityManager, codigoPedido: number): Promise<number> {
    const pedido = await manager.findOne(Pedido, { where: { codigoPedido } });
    if (!pedido || !pedido.integrado) return 0;

    const accessions = pedido.exames.map((e) => e.accessionNumber);
    const exames = await manager.find(Exame, { where: { accessionNumber: In(accessions) } });
    if (exames.length === 0) return 0;

    const documentos = await manager.find(Documento, { where: { codigoPedido }, relations: { exames: true } });
    let vinculados = 0;

    for (const documento of documentos) {
      const jaVinculados = new Set(documento.exames.map((e) => e.accessionNumber));
      const novos = exames.filter((e) => !jaVinculados.has(e.accessionNumber));
      if (novos.length === 0 && documento.integrado) continue;

      documento.exames = [...documento.exames, ...novos];
      documento.integrado = true;
      await manager.save(documento);
      vinculados++;

      this.logger.log({
        evento: 'documento_vinculado',
        codigoDocumento: documento.codigoDocumento,
        codigoPedido,
        accessionNumbers: novos.map((e) => e.accessionNumber),
      });
    }
    return vinculados;
  }
}
