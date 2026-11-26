import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Pedido } from './pedido.entity';

/** Exame solicitado dentro de um pedido. O AccessionNumber é a chave que liga o pedido à imagem (DICOM). */
@Entity('itens_pedido')
@Index(['pedido', 'codigoItemPedido'], { unique: true })
export class ItemPedido {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'integer' })
  codigoItemPedido!: number;

  @Index()
  @Column({ type: 'varchar', length: 64 })
  accessionNumber!: string;

  @Column({ type: 'varchar', length: 16 })
  modalidade!: string;

  @Column({ type: 'varchar', length: 200 })
  nomeProcedimento!: string;

  @ManyToOne(() => Pedido, (pedido) => pedido.exames, { onDelete: 'CASCADE' })
  pedido!: Pedido;
}
