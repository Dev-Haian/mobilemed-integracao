import { Column, CreateDateColumn, Entity, Index, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Exame } from '../exames/exame.entity';

/** Documento anexo (pedido escaneado, termo etc.). Único pela combinação CodigoDocumento + CodigoPedido. */
@Entity('documentos')
@Index(['codigoDocumento', 'codigoPedido'], { unique: true })
export class Documento {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'integer' })
  codigoDocumento!: number;

  /** Referência lógica ao pedido: o documento pode chegar antes do pedido, por isso não há FK. */
  @Index()
  @Column({ type: 'integer' })
  codigoPedido!: number;

  @Column({ type: 'varchar', length: 200 })
  nomeDocumento!: string;

  /** Conteúdo em base64. Storage real de anexos está fora do escopo do desafio. */
  @Column({ type: 'text' })
  documento!: string;

  @Column({ type: 'boolean', default: false })
  integrado!: boolean;

  @ManyToMany(() => Exame, (exame) => exame.documentos)
  @JoinTable({ name: 'documentos_exames' })
  exames!: Exame[];

  @CreateDateColumn()
  recebidoEm!: Date;
}
