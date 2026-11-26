import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { toDocumentoView } from '../common/mappers';
import { DocumentosService } from './documentos.service';
import { DocumentoDto } from './dto/documento.dto';

@ApiTags('Documentos')
@Controller('documentos')
export class DocumentosController {
  constructor(private readonly service: DocumentosService) {}

  @Post()
  @ApiOperation({
    summary: 'Recebe um documento vinculado a um pedido',
    description: 'Se o pedido já estiver integrado, o documento é vinculado aos exames. Senão, fica pendente.',
  })
  @ApiCreatedResponse()
  @ApiConflictResponse({ description: 'Documento duplicado (mesmo CodigoDocumento + CodigoPedido)' })
  async receber(@Body() dto: DocumentoDto) {
    return toDocumentoView(await this.service.receber(dto));
  }

  @Get(':codigoPedido')
  @ApiOperation({ summary: 'Lista os documentos de um pedido' })
  async listar(@Param('codigoPedido', ParseIntPipe) codigoPedido: number) {
    return (await this.service.listarPorPedido(codigoPedido)).map(toDocumentoView);
  }
}
