import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { VinculacaoService } from '../integracao/vinculacao.service';
import { Documento } from './documento.entity';
import { DocumentoDto } from './dto/documento.dto';

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly vinculacao: VinculacaoService,
  ) {}

  async receber(dto: DocumentoDto): Promise<Documento> {
    return this.dataSource.transaction(async (manager) => {
      // Regra 3: não aceita a mesma combinação CodigoDocumento + CodigoPedido.
      // O índice único no banco é a segunda barreira, caso duas requisições iguais cheguem juntas.
      const existente = await manager.findOne(Documento, {
        where: { codigoDocumento: dto.CodigoDocumento, codigoPedido: dto.CodigoPedido },
      });
      if (existente) {
        this.logger.warn({ evento: 'documento_duplicado', codigoDocumento: dto.CodigoDocumento, codigoPedido: dto.CodigoPedido });
        throw new ConflictException(
          `Documento ${dto.CodigoDocumento} já recebido para o pedido ${dto.CodigoPedido}`,
        );
      }

      const documento = await manager.save(
        manager.create(Documento, {
          codigoDocumento: dto.CodigoDocumento,
          codigoPedido: dto.CodigoPedido,
          nomeDocumento: dto.NomeDocumento,
          documento: dto.Documento,
          integrado: false,
          exames: [],
        }),
      );

      // Se o pedido já estiver integrado, vincula aos exames; senão o documento fica pendente.
      await this.vinculacao.vincularDocumentosDoPedido(manager, dto.CodigoPedido);

      const salvo = await manager.findOneOrFail(Documento, { where: { id: documento.id }, relations: { exames: true } });
      this.logger.log({
        evento: 'documento_recebido',
        codigoDocumento: salvo.codigoDocumento,
        codigoPedido: salvo.codigoPedido,
        integrado: salvo.integrado,
      });
      return salvo;
    });
  }

  /** Lista os documentos do pedido. Retorna lista vazia (200) quando não há documentos. */
  async listarPorPedido(codigoPedido: number): Promise<Documento[]> {
    return this.dataSource.manager.find(Documento, {
      where: { codigoPedido },
      relations: { exames: true },
      order: { codigoDocumento: 'ASC' },
    });
  }
}
