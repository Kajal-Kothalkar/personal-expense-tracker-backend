
import {
    Injectable,
    Logger,
    OnModuleInit,
    OnModuleDestroy,
  } from '@nestjs/common';
  import { ConfigService } from '@nestjs/config';
  import knex, { Knex } from 'knex';
  
  @Injectable()
  export class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(DatabaseService.name);
  
    public readonly knex: Knex;
  
    constructor(private readonly configService: ConfigService) {
      this.knex = knex({
        client: 'pg',
        connection: {
          host: this.configService.get<string>('DB_HOST'),
          port: Number(this.configService.get<string>('DB_PORT')),
          user: this.configService.get<string>('DB_USERNAME'),
          password: this.configService.get<string>('DB_PASSWORD'),
          database: this.configService.get<string>('DB_NAME'),
        },
      });
    }
  
    async onModuleInit() {
      await this.knex.raw('SELECT 1');
      this.logger.log('PostgreSQL database connected successfully');
    }
  
    async onModuleDestroy() {
      await this.knex.destroy();
    }
  }
  