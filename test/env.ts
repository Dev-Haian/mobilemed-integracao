import { Logger } from '@nestjs/common';

process.env.DB_TYPE = 'sqljs';
process.env.LOG_LEVEL = 'silent';
Logger.overrideLogger(false);
