import { Body, Controller, Get, Param, ParseIntPipe, Post, Res } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { toPedidoView } from '../common/mappers';
import { PedidoDto } from './dto/pedido.dto';
import { PedidosService } from './pedidos.service';

@ApiTags('Pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly service: PedidosService) {}

  @Post()
  @ApiOperation({
    summary: 'Recebe um pedido de exame',
    description:
      '201 quando o pedido é novo; 200 quando o pedido já existia (adiciona apenas exames novos). ' +
      'O pedido fica integrado se já houver exame com algum AccessionNumber dele.',
  })
  async receber(@Body() dto: PedidoDto, @Res({ passthrough: true }) res: Response) {
    const r = await this.service.receber(dto);
    res.status(r.criado ? 201 : 200);
    return { ...toPedidoView(r.pedido), ExamesAdicionados: r.examesAdicionados, ExamesIgnorados: r.examesIgnorados };
  }

  @Get(':codigoPedido')
  @ApiOperation({ summary: 'Consulta um pedido' })
  @ApiOkResponse() @ApiNotFoundResponse()
  async buscar(@Param('codigoPedido', ParseIntPipe) codigoPedido: number) {
    return toPedidoView(await this.service.buscar(codigoPedido));
  }
}
