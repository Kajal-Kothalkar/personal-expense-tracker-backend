
exports.up = async function (knex) {
    await knex.schema.createTable('future_plans', (table) => {
      // Primary key
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      // Foreign keys
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      table
        .uuid('account_id')
        .notNullable()
        .references('id')
        .inTable('accounts')
        .onDelete('RESTRICT')
        .onUpdate('CASCADE');
  
      // Plan details
      table.string('name', 150).notNullable();
  
      table.decimal('target_amount', 12, 2).notNullable();
  
      table
        .decimal('saved_amount', 12, 2)
        .notNullable()
        .defaultTo(0);
  
      // Plan archive status
      table.boolean('is_archived').notNullable().defaultTo(false);
  
      // Timestamps
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      table
        .timestamp('updated_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      // Amount constraints
      table.check('target_amount > 0', [], 'future_plans_target_amount_check');
  
      table.check(
        'saved_amount >= 0 AND saved_amount <= target_amount',
        [],
        'future_plans_saved_amount_check',
      );
    });
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('future_plans');
  };
  