import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { toExameView } from '../common/mappers';
import { ExameDto } from './dto/exame.dto';
import { ExamesService } from './exames.service';

@ApiTags('Exames')
@Controller('exames')
export class ExamesController {
  constructor(private readonly service: ExamesService) {}

  @Post()
  @ApiOperation({
    summary: 'Simula a chegada de um exame (imagem DICOM)',
    description:
      '201 na primeira chegada; 200 se o exame for reenviado. Marca como integrados os pedidos com o mesmo ' +
      'AccessionNumber e vincula os documentos pendentes desses pedidos.',
  })
  async receber(@Body() dto: ExameDto, @Res({ passthrough: true }) res: Response) {
    const r = await this.service.receber(dto);
    res.status(r.criado ? 201 : 200);
    return { ...toExameView(r.exame), PedidosIntegrados: r.pedidosIntegrados };
  }

  @Get(':accessionNumber')
  @ApiOperation({ summary: 'Consulta um exame e seus documentos vinculados' })
  @ApiNotFoundResponse()
  async buscar(@Param('accessionNumber') accessionNumber: string) {
    return toExameView(await this.service.buscar(accessionNumber));
  }
}
