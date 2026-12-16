
import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';

import { DatabaseService } from '../../database/database.service';

@Injectable()
export class RefreshTokensRepository {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  // Store a hashed refresh token.
  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    trx?: Knex.Transaction,
  ) {
    const db = trx ?? this.databaseService.knex;

    const [refreshToken] = await db('refresh_tokens')
      .insert({
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .returning([
        'id',
        'user_id',
        'expires_at',
        'created_at',
      ]);

    return refreshToken;
  }

  
  // Find an active refresh token using its hash.
  // Lock the row when running inside a transaction.
  async findActiveByTokenHash(
    tokenHash: string,
    trx?: Knex.Transaction,
  ) {
    const db = trx ?? this.databaseService.knex;

    const query = db('refresh_tokens')
      .where({
        token_hash: tokenHash,
      })
      .whereNull('revoked_at')
      .where('expires_at', '>', db.fn.now());

    if (trx) {
      query.forUpdate();
    }

    return query.first();
  }


  // Revoke one refresh token.
  async revokeById(
    id: string,
    trx?: Knex.Transaction,
  ) {
    const db = trx ?? this.databaseService.knex;

    const [revokedToken] = await db('refresh_tokens')
      .where({
        id,
      })
      .whereNull('revoked_at')
      .update({
        revoked_at: db.fn.now(),
      })
      .returning(['id']);

    return Boolean(revokedToken);
  }

  // Revoke all refresh tokens belonging to a user.
  async revokeAllForUser(userId: string) {
    return this.databaseService.knex('refresh_tokens')
      .where({
        user_id: userId,
      })
      .whereNull('revoked_at')
      .update({
        revoked_at: this.databaseService.knex.fn.now(),
      });
  }

  // Find a refresh token by its hash, including revoked tokens.
  async findByTokenHash(tokenHash: string) {
    return this.databaseService.knex('refresh_tokens')
      .where({
        token_hash: tokenHash,
      })
      .first();
  }

}
