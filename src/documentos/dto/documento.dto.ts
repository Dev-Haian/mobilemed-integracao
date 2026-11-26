import { ApiProperty } from '@nestjs/swagger';
import { IsBase64, IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';

export class DocumentoDto {
  @ApiProperty({ example: 251 })
  @IsInt() @IsPositive()
  CodigoDocumento!: number;

  @ApiProperty({ example: 616 })
  @IsInt() @IsPositive()
  CodigoPedido!: number;

  @ApiProperty({ example: 'PEDIDO' })
  @IsString() @IsNotEmpty() @MaxLength(200)
  NomeDocumento!: string;

  @ApiProperty({ example: 'SGVsbG8gTW9iaWxlbWVk', description: 'Conteúdo em base64' })
  @IsBase64()
  Documento!: string;
}
