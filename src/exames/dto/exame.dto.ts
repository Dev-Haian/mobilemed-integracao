import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ExameDto {
  @ApiProperty({ example: '930' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  AccessionNumber!: string;

  @ApiProperty({ example: 'ALEFHER MONTONI DE ALMEIDA' })
  @IsString() @IsNotEmpty() @MaxLength(200)
  NomePaciente!: string;

  @ApiProperty({ example: 'CR' })
  @IsString() @IsNotEmpty() @MaxLength(16)
  Modalidade!: string;

  @ApiProperty({ example: 'NOVO', required: false, default: 'NOVO' })
  @IsOptional() @IsString() @MaxLength(32)
  Status?: string;
}
