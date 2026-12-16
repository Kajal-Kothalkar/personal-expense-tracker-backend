
exports.up = async function (knex) {
    await knex.schema.createTable('statutory_records', (table) => {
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
  
      // Record details
      table.string('type', 10).notNullable();
      table.string('name', 150).nullable();
      table.decimal('amount', 12, 2).notNullable();
      table.date('record_month').notNullable();
  
      // Timestamps
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      table
        .timestamp('updated_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
  
      // Only PF and ESI are allowed
      table.check(
        `"type" IN ('PF', 'ESI')`,
        [],
        'statutory_records_type_check',
      );
  
      // Amount must be positive
      table.check(
        'amount > 0',
        [],
        'statutory_records_amount_check',
      );
  
      // Only one PF and one ESI record per user per month
      table.unique(
        ['user_id', 'type', 'record_month'],
        { indexName: 'statutory_records_user_type_month_unique' },
      );
  
      // Record month must be the first day of its month
      table.check(
        'EXTRACT(DAY FROM record_month) = 1',
        [],
        'statutory_records_month_check',
      );
    });
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('statutory_records');
  };
  