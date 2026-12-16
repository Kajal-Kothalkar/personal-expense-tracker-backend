
exports.up = async function (knex) {
    await knex.schema.createTable('budgets', (table) => {
      // Primary key
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      // User foreign key column
      table.uuid('user_id').notNullable();
  
      // Foreign key relationship
      table
        .foreign('user_id')
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Budget details
      table.decimal('amount', 12, 2).notNullable();
  
      table.date('effective_from').notNullable();
  
      // Timestamps
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      table
        .timestamp('updated_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      // Amount must be positive
      table.check('amount > 0', [], 'budgets_amount_check');
  
      // Effective date must be the first day of the month
      table.check(
        'EXTRACT(DAY FROM effective_from) = 1',
        [],
        'budgets_effective_from_check',
      );
  
      // One budget record per user per effective month
      table.unique(
        ['user_id', 'effective_from'],
        { indexName: 'budgets_user_effective_from_unique' },
      );
    });
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('budgets');
  };
  