
exports.up = async function (knex) {
    await knex.schema.createTable('transactions', (table) => {
      // Primary key
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      // User foreign key
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Transaction details
      table.string('name', 150).notNullable();
      table.string('type', 30).notNullable();
  
      // Account foreign keys
      table
        .uuid('from_account_id')
        .nullable()
        .references('id')
        .inTable('accounts')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      table
        .uuid('to_account_id')
        .nullable()
        .references('id')
        .inTable('accounts')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Future plan foreign key
      table
        .uuid('future_plan_id')
        .nullable()
        .references('id')
        .inTable('future_plans')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Amount and description
      table.decimal('amount', 12, 2).notNullable();
  
      table.text('description').nullable();
  
      // Transaction date
      table.date('transaction_date').notNullable();
  
      // Timestamps
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      table
        .timestamp('updated_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      // Allowed transaction types
      table.check(
        `"type" IN (
          'Salary',
          'Other Income',
          'Expense',
          'Account Transfer',
          'Future Plan Reserve',
          'Future Plan Release'
        )`,
        [],
        'transactions_type_check',
      );
  
      // Amount must be positive
      table.check('amount > 0', [], 'transactions_amount_check');
    });
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('transactions');
  };
  