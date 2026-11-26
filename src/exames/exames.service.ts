import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { VinculacaoService } from '../integracao/vinculacao.service';
import { ItemPedido } from '../pedidos/item-pedido.entity';
import { Pedido } from '../pedidos/pedido.entity';
import { ExameDto } from './dto/exame.dto';
import { Exame } from './exame.entity';

export interface ResultadoExame {
  exame: Exame;
  criado: boolean;
  pedidosIntegrados: number[];
}

@Injectable()
export class ExamesService {
  private readonly logger = new Logger(ExamesService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly vinculacao: VinculacaoService,
  ) {}

  async receber(dto: ExameDto): Promise<ResultadoExame> {
    return this.dataSource.transaction(async (manager) => {
      // O mesmo exame pode ser reenviado pelo PACS: tratamos como idempotente (atualiza, não duplica).
      let exame = await manager.findOne(Exame, { where: { accessionNumber: dto.AccessionNumber } });
      const criado = !exame;
      exame = manager.merge(Exame, exame ?? manager.create(Exame), {
        accessionNumber: dto.AccessionNumber,
        nomePaciente: dto.NomePaciente,
        modalidade: dto.Modalidade,
        status: dto.Status ?? exame?.status ?? 'NOVO',
      });
      await manager.save(exame);

      // Regra 4: procura pedidos com o mesmo AccessionNumber, marca como integrados e vincula documentos pendentes.
      const itens = await manager.find(ItemPedido, {
        where: { accessionNumber: dto.AccessionNumber },
        relations: { pedido: true },
      });
      const codigosPedido = [...new Set(itens.map((i) => i.pedido.codigoPedido))];

      for (const codigoPedido of codigosPedido) {
        await manager.update(Pedido, { codigoPedido }, { integrado: true });
        await this.vinculacao.vincularDocumentosDoPedido(manager, codigoPedido);
      }

      if (codigosPedido.length === 0) {
        this.logger.warn({ evento: 'exame_sem_pedido', accessionNumber: dto.AccessionNumber });
      }
      this.logger.log({
        evento: criado ? 'exame_recebido' : 'exame_reenviado',
        accessionNumber: dto.AccessionNumber,
        pedidosIntegrados: codigosPedido,
      });

      const salvo = await manager.findOneOrFail(Exame, {
        where: { accessionNumber: dto.AccessionNumber },
        relations: { documentos: true },
      });
      return { exame: salvo, criado, pedidosIntegrados: codigosPedido };
    });
  }

  async buscar(accessionNumber: string): Promise<Exame> {
    const exame = await this.dataSource.manager.findOne(Exame, {
      where: { accessionNumber },
      relations: { documentos: true },
    });
    if (!exame) throw new NotFoundException(`Exame ${accessionNumber} não encontrado`);
    return exame;
  }
}
