
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class UsersRepository {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  // Find a user using email.
  async findByEmail(email: string) {
    return this.databaseService
      .knex('users')
      .whereRaw('LOWER(email) = LOWER(?)', [email])
      .first();
  }

  // Create a user.
  async createUser(userData: {
    name: string;
    email: string;
    password: string;
  }) {
    const [user] = await this.databaseService
      .knex('users')
      .insert(userData)
      .returning([
        'id',
        'name',
        'email',
        'created_at',
      ]);

    return user;
  }

  // Find a user by ID without returning the password.
  async findById(id: string) {
    return this.databaseService
      .knex('users')
      .where({ id })
      .select(
        'id',
        'name',
        'email',
        'phone',
        'address',
        'profile_photo',
        'created_at',
      )
      .first();
  }

  // Find a user's password hash for password verification.
  async findPasswordById(id: string) {
    return this.databaseService
      .knex('users')
      .where({ id })
      .select('password')
      .first();
  }

  // Update user profile.
  async updateProfile(
    id: string,
    userData: {
      name?: string;
      phone?: string | null;
      address?: string | null;
    },
  ) {
    const [user] = await this.databaseService
      .knex('users')
      .where({ id })
      .update(userData)
      .returning([
        'id',
        'name',
        'email',
        'phone',
        'address',
        'profile_photo',
        'created_at',
      ]);

    return user;
  }

  // Update profile photo.
  async updateProfilePhoto(
    id: string,
    profilePhoto: string | null,
  ) {
    const [user] = await this.databaseService
      .knex('users')
      .where({ id })
      .update({
        profile_photo: profilePhoto,
      })
      .returning([
        'id',
        'name',
        'email',
        'phone',
        'address',
        'profile_photo',
        'created_at',
      ]);

    return user;
  }

  // Update password hash.
  async updatePassword(
    id: string,
    hashedPassword: string,
  ) {
    await this.databaseService
      .knex('users')
      .where({ id })
      .update({
        password: hashedPassword,
      });
  }
}
