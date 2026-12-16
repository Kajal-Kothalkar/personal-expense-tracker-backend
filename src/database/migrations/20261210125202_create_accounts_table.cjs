
exports.up = async function (knex) {
    await knex.schema.createTable('accounts', (table) => {
      // Primary key
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      // Foreign key
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Account details
      table.string('type', 30).notNullable();
  
      table
        .decimal('balance', 12, 2)
        .notNullable()
        .defaultTo(0);
  
      // Timestamp
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      // Only three supported account types
      table.check(
        `"type" IN ('Salary Account', 'Savings Account', 'Cash Wallet')`,
        [],
        'accounts_type_check',
      );
  
      // Balance cannot be negative
      table.check('balance >= 0', [], 'accounts_balance_check');
  
      // Each user can have only one account of each type
      table.unique(['user_id', 'type'], {
        indexName: 'accounts_user_id_type_unique',
      });
    });
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('accounts');
  };
  