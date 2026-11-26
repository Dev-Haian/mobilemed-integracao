import { Column, CreateDateColumn, Entity, ManyToMany, PrimaryColumn } from 'typeorm';
import { Documento } from '../documentos/documento.entity';

/** Exame (imagem) que chegou à plataforma. Simula o evento de chegada de um estudo DICOM. */
@Entity('exames')
export class Exame {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  accessionNumber!: string;

  @Column({ type: 'varchar', length: 200 })
  nomePaciente!: string;

  @Column({ type: 'varchar', length: 16 })
  modalidade!: string;

  @Column({ type: 'varchar', length: 32, default: 'NOVO' })
  status!: string;

  @ManyToMany(() => Documento, (documento) => documento.exames)
  documentos!: Documento[];

  @CreateDateColumn()
  recebidoEm!: Date;
}
