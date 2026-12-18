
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
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    this.knex = knex({
      client: 'pg',

      connection: isProduction
        ? {
            connectionString:
              this.configService.get<string>('DATABASE_URL'),
            ssl: {
              rejectUnauthorized: false,
            },
          }
        : {
            host: this.configService.get<string>('DB_HOST'),
            port: Number(this.configService.get<string>('DB_PORT')),
            user: this.configService.get<string>('DB_USERNAME'),
            password: this.configService.get<string>('DB_PASSWORD'),
            database: this.configService.get<string>('DB_NAME'),
          },

      pool: {
        min: 0,
        max: 5,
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
