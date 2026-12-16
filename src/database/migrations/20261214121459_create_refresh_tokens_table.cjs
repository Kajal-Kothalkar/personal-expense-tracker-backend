
/**
 * Create refresh_tokens table.
 */

exports.up = function (knex) {
    return knex.schema.createTable('refresh_tokens', (table) => {
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      table.uuid('user_id').notNullable();
  
      table
        .foreign('user_id')
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
        .onUpdate('CASCADE');
  
      table.string('token_hash', 255).notNullable();
  
      table.timestamp('expires_at', { useTz: true }).notNullable();
  
      table.timestamp('revoked_at', { useTz: true }).nullable();
  
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      table.index('user_id', 'refresh_tokens_user_id_index');
      table.index('expires_at', 'refresh_tokens_expires_at_index');
    });
  };
  
  exports.down = function (knex) {
    return knex.schema.dropTableIfExists('refresh_tokens');
  };
  