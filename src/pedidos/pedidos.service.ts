import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { VinculacaoService } from '../integracao/vinculacao.service';
import { PedidoDto } from './dto/pedido.dto';
import { ItemPedido } from './item-pedido.entity';
import { Pedido } from './pedido.entity';

export interface ResultadoPedido {
  pedido: Pedido;
  criado: boolean;
  examesAdicionados: number;
  examesIgnorados: number;
}

@Injectable()
export class PedidosService {
  private readonly logger = new Logger(PedidosService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly vinculacao: VinculacaoService,
  ) {}

  async receber(dto: PedidoDto): Promise<ResultadoPedido> {
    return this.dataSource.transaction(async (manager) => {
      let pedido = await manager.findOne(Pedido, { where: { codigoPedido: dto.CodigoPedido } });
      const criado = !pedido;

      if (!pedido) {
        pedido = manager.create(Pedido, {
          codigoPedido: dto.CodigoPedido,
          nomePaciente: dto.NomePaciente,
          dataNascimento: dto.DataNascimento,
          sexo: dto.Sexo,
          codUnidade: dto.CodUnidade,
          integrado: false,
          exames: [],
        });
      }

      // Regra 1: só adiciona exames que ainda não existem no pedido (por CodigoItemPedido ou AccessionNumber).
      const codigos = new Set(pedido.exames.map((e) => e.codigoItemPedido));
      const accessions = new Set(pedido.exames.map((e) => e.accessionNumber));
      let examesAdicionados = 0;
      let examesIgnorados = 0;

      for (const item of dto.Exames) {
        if (codigos.has(item.CodigoItemPedido) || accessions.has(item.AccessionNumber)) {
          examesIgnorados++;
          continue;
        }
        pedido.exames.push(
          manager.create(ItemPedido, {
            codigoItemPedido: item.CodigoItemPedido,
            accessionNumber: item.AccessionNumber,
            modalidade: item.Modalidade,
            nomeProcedimento: item.NomeProcedimento,
          }),
        );
        codigos.add(item.CodigoItemPedido);
        accessions.add(item.AccessionNumber);
        examesAdicionados++;
      }

      // Regra 2: integrado se já existe exame com algum AccessionNumber do pedido. Uma vez integrado, não volta.
      if (!pedido.integrado) {
        pedido.integrado = await this.vinculacao.existeExameParaPedido(manager, pedido);
      }

      pedido = await manager.save(pedido);

      // Documentos que chegaram antes do pedido ficam pendentes; se o pedido já nasce integrado, vincula agora.
      if (pedido.integrado) {
        await this.vinculacao.vincularDocumentosDoPedido(manager, pedido.codigoPedido);
      }

      this.logger.log({
        evento: criado ? 'pedido_criado' : 'pedido_atualizado',
        codigoPedido: pedido.codigoPedido,
        integrado: pedido.integrado,
        examesAdicionados,
        examesIgnorados,
      });

      const atualizado = await manager.findOneOrFail(Pedido, { where: { codigoPedido: pedido.codigoPedido } });
      return { pedido: atualizado, criado, examesAdicionados, examesIgnorados };
    });
  }

  async buscar(codigoPedido: number): Promise<Pedido> {
    const pedido = await this.dataSource.manager.findOne(Pedido, { where: { codigoPedido } });
    if (!pedido) throw new NotFoundException(`Pedido ${codigoPedido} não encontrado`);
    return pedido;
  }
}
