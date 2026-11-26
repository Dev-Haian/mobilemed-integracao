import { Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { ItemPedido } from './item-pedido.entity';

/** Pedido médico vindo do sistema hospitalar. Identificado pelo CodigoPedido de origem. */
@Entity('pedidos')
export class Pedido {
  @PrimaryColumn({ type: 'integer' })
  codigoPedido!: number;

  @Column({ type: 'varchar', length: 200 })
  nomePaciente!: string;

  /** Mantido como texto no formato de origem (AAAAMMDD), igual ao DICOM. */
  @Column({ type: 'varchar', length: 8 })
  dataNascimento!: string;

  @Column({ type: 'varchar', length: 1 })
  sexo!: string;

  @Column({ type: 'integer' })
  codUnidade!: number;

  @Column({ type: 'boolean', default: false })
  integrado!: boolean;

  @OneToMany(() => ItemPedido, (item) => item.pedido, { cascade: true, eager: true })
  exames!: ItemPedido[];

  @CreateDateColumn()
  criadoEm!: Date;

  @UpdateDateColumn()
  atualizadoEm!: Date;
}
