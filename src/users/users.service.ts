
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import * as bcrypt from 'bcrypt';

import { UsersRepository } from './repositories/users.repository';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfilePhotoDto } from './dto/update-profile-photo.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
  ) {}

  // Validate user ID and check whether the user exists.
  private async validateUser(userId: string) {
    if (!userId || !isUUID(userId)) {
      throw new BadRequestException(
        'Authenticated user ID must be a valid UUID',
      );
    }

    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Find a user using email.
  async findByEmail(email: string) {
    return this.usersRepository.findByEmail(email);
  }

  // Find a user using ID.
  async findById(id: string) {
    return this.usersRepository.findById(id);
  }

  // Create a user.
  async createUser(userData: {
    name: string;
    email: string;
    password: string;
  }) {
    return this.usersRepository.createUser(userData);
  }

  // Get current user's profile.
  async getProfile(userId: string) {
    return this.validateUser(userId);
  }

  // Update current user's profile.
  async updateProfile(
    userId: string,
    updateUserDto: UpdateUserDto,
  ) {
    await this.validateUser(userId);

    const userData = Object.fromEntries(
      Object.entries(updateUserDto).filter(
        ([, value]) => value !== undefined,
      ),
    );

    if (Object.keys(userData).length === 0) {
      throw new BadRequestException(
        'At least one profile field is required',
      );
    }

    return this.usersRepository.updateProfile(
      userId,
      userData,
    );
  }

  // Update profile photo.
  async updateProfilePhoto(
    userId: string,
    updatePhotoDto: UpdateProfilePhotoDto,
  ) {
    await this.validateUser(userId);

    if (updatePhotoDto.profile_photo === undefined) {
      throw new BadRequestException(
        'profile_photo field is required',
      );
    }

    return this.usersRepository.updateProfilePhoto(
      userId,
      updatePhotoDto.profile_photo,
    );
  }

  // Change current user's password.
  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ) {
    await this.validateUser(userId);

    const { current_password, new_password } =
      changePasswordDto;

    if (current_password === new_password) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const passwordRecord =
      await this.usersRepository.findPasswordById(userId);

    if (!passwordRecord) {
      throw new NotFoundException('User password not found');
    }

    const isPasswordValid = await bcrypt.compare(
      current_password,
      passwordRecord.password,
    );

    if (!isPasswordValid) {
      throw new BadRequestException(
        'Current password is incorrect',
      );
    }

    const hashedPassword = await bcrypt.hash(
      new_password,
      12,
    );

    await this.usersRepository.updatePassword(
      userId,
      hashedPassword,
    );

    return {
      message: 'Password changed successfully',
    };
  }
}
