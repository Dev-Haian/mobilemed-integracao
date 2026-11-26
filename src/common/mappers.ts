import { Documento } from '../documentos/documento.entity';
import { Exame } from '../exames/exame.entity';
import { Pedido } from '../pedidos/pedido.entity';

/**
 * As respostas mantêm o mesmo padrão de nomes do contrato de entrada (PascalCase),
 * para que os sistemas integrados não precisem lidar com dois formatos.
 */
export const toPedidoView = (p: Pedido) => ({
  CodigoPedido: p.codigoPedido,
  NomePaciente: p.nomePaciente,
  DataNascimento: p.dataNascimento,
  Sexo: p.sexo,
  CodUnidade: p.codUnidade,
  Integrado: p.integrado,
  Exames: (p.exames ?? [])
    .sort((a, b) => a.codigoItemPedido - b.codigoItemPedido)
    .map((i) => ({
      CodigoItemPedido: i.codigoItemPedido,
      AccessionNumber: i.accessionNumber,
      Modalidade: i.modalidade,
      NomeProcedimento: i.nomeProcedimento,
    })),
});

export const toDocumentoView = (d: Documento) => ({
  CodigoDocumento: d.codigoDocumento,
  CodigoPedido: d.codigoPedido,
  NomeDocumento: d.nomeDocumento,
  Documento: d.documento,
  Integrado: d.integrado,
  ExamesVinculados: (d.exames ?? []).map((e) => e.accessionNumber).sort(),
});

export const toExameView = (e: Exame) => ({
  AccessionNumber: e.accessionNumber,
  NomePaciente: e.nomePaciente,
  Modalidade: e.modalidade,
  Status: e.status,
  Documentos: (e.documentos ?? [])
    .map((d) => ({ CodigoDocumento: d.codigoDocumento, CodigoPedido: d.codigoPedido, NomeDocumento: d.nomeDocumento }))
    .sort((a, b) => a.CodigoDocumento - b.CodigoDocumento),
});
