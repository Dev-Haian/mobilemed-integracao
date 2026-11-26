import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsPositive, IsString, Matches, MaxLength, ValidateNested,
} from 'class-validator';

/** Os nomes dos campos seguem o contrato do sistema de origem (PascalCase). */
export class ItemPedidoDto {
  @ApiProperty({ example: 930 })
  @IsInt() @IsPositive()
  CodigoItemPedido!: number;

  @ApiProperty({ example: '930' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  AccessionNumber!: string;

  @ApiProperty({ example: 'CR', description: 'Modalidade DICOM (CR, CT, MR, US...)' })
  @IsString() @IsNotEmpty() @MaxLength(16)
  Modalidade!: string;

  @ApiProperty({ example: 'RX ANTEBRACO ESQUERDO' })
  @IsString() @IsNotEmpty() @MaxLength(200)
  NomeProcedimento!: string;
}

export class PedidoDto {
  @ApiProperty({ example: 616 })
  @IsInt() @IsPositive()
  CodigoPedido!: number;

  @ApiProperty({ example: 'ALEFHER MONTONI DE ALMEIDA' })
  @IsString() @IsNotEmpty() @MaxLength(200)
  NomePaciente!: string;

  @ApiProperty({ example: '19970601', description: 'Formato AAAAMMDD' })
  @Matches(/^\d{8}$/, { message: 'DataNascimento deve estar no formato AAAAMMDD' })
  DataNascimento!: string;

  @ApiProperty({ example: 'M', enum: ['M', 'F', 'O'] })
  @IsIn(['M', 'F', 'O'])
  Sexo!: string;

  @ApiProperty({ example: 104 })
  @IsInt() @IsPositive()
  CodUnidade!: number;

  @ApiProperty({ type: [ItemPedidoDto] })
  @IsArray() @ArrayMinSize(1)
  @ValidateNested({ each: true }) @Type(() => ItemPedidoDto)
  Exames!: ItemPedidoDto[];
}
