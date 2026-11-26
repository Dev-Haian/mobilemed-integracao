import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Documento } from '../documentos/documento.entity';
import { Exame } from '../exames/exame.entity';
import { ItemPedido } from '../pedidos/item-pedido.entity';
import { Pedido } from '../pedidos/pedido.entity';

export const entities = [Pedido, ItemPedido, Documento, Exame];

/**
 * PostgreSQL no Docker (padrão). Para rodar sem Docker ou nos testes, DB_TYPE=sqljs usa um banco em memória.
 * synchronize=true é uma simplificação do desafio; em produção o correto seria usar migrations.
 */
export function databaseConfig(): TypeOrmModuleOptions {
  if ((process.env.DB_TYPE ?? 'postgres') === 'sqljs') {
    return { type: 'sqljs', entities, synchronize: true, logging: false };
  }
  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'mobilemed',
    password: process.env.DB_PASSWORD ?? 'mobilemed',
    database: process.env.DB_NAME ?? 'integracao',
    entities,
    synchronize: true,
    retryAttempts: 10,
    retryDelay: 2000,
  };
}
