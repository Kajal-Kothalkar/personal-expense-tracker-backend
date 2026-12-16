
exports.up = async function (knex) {
    await knex.schema.createTable('users', (table) => {
      // Primary key
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));
  
      // User details
      table.string('name', 150).notNullable();
      table.string('email', 255).notNullable();
      table.string('password', 255).notNullable();
  
      // Optional details
      table.string('phone', 20).nullable();
      table.text('address').nullable();
      table.text('profile_photo').nullable();
  
      // Timestamp
      table
        .timestamp('created_at', { useTz: true })
        .notNullable()
        .defaultTo(knex.fn.now());
    });
  
    // Email must be unique regardless of uppercase/lowercase.
    await knex.raw(
      'CREATE UNIQUE INDEX users_email_unique ON users (LOWER(email))',
    );
  };
  
  exports.down = async function (knex) {
    await knex.schema.dropTableIfExists('users');
  };
  