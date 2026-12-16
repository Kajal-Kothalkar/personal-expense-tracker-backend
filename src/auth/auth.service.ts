
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { Knex } from 'knex';

import { UsersService } from '../users/users.service';
import { DatabaseService } from '../database/database.service';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

interface RefreshTokenPayload {
  sub: string;
  email: string;
  exp: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
  ) {}

  // USER REGISTRATION
  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      12,
    );

    const user = await this.usersService.createUser({
      name: registerDto.name.trim(),
      email,
      password: hashedPassword,
    });

    const tokens = await this.generateTokens(user.id, user.email);

    return {
      message: 'Registration successful',
      ...tokens,
      user,
    };
  }

  // USER LOGIN
  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(user.id, user.email);

    return {
      message: 'Login successful',
      ...tokens,
      user: await this.usersService.findById(user.id),
    };
  }

  // REFRESH ACCESS TOKEN AND ROTATE REFRESH TOKEN
  async refresh(refreshTokenDto: RefreshTokenDto) {
    const refreshToken = refreshTokenDto.refreshToken;

    const refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
    );

    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not configured');
    }

    let payload: RefreshTokenPayload;

    // Verify refresh token signature and expiry
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        {
          secret: refreshSecret,
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!payload.sub || !payload.email || !payload.exp) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Hash the received refresh token
    const tokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    // Rotate tokens inside one database transaction
    return this.databaseService.knex.transaction(async (trx) => {
      // Find and lock the active refresh token
      const storedToken =
        await this.refreshTokensRepository.findActiveByTokenHash(
          tokenHash,
          trx,
        );

      if (!storedToken || storedToken.user_id !== payload.sub) {
        throw new UnauthorizedException(
          'Refresh token is invalid or has already been used',
        );
      }

      // Revoke the old refresh token
      await this.refreshTokensRepository.revokeById(
        storedToken.id,
        trx,
      );

      // Generate and store a new pair of tokens
      const tokens = await this.generateTokens(
        payload.sub,
        payload.email,
        trx,
      );

      return {
        message: 'Token refreshed successfully',
        ...tokens,
      };
    });
  }

  // GENERATE ACCESS AND REFRESH TOKENS
  private async generateTokens(
    userId: string,
    email: string,
    trx?: Knex.Transaction,
  ) {
    const payload = {
      sub: userId,
      email,
    };

    // Generate access token
    const accessToken = await this.jwtService.signAsync(payload);

    const refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
    );

    const refreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d';

    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not configured');
    }

    // Generate refresh token
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
    });

    // Hash refresh token
    const tokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    // Get actual expiry timestamp from the signed token
    const decodedToken =
      await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        {
          secret: refreshSecret,
        },
      );

    const expiresAt = new Date(decodedToken.exp * 1000);

    // Store hashed refresh token
    await this.refreshTokensRepository.create(
      userId,
      tokenHash,
      expiresAt,
      trx,
    );

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  // USER LOGOUT
  async logout(refreshTokenDto: RefreshTokenDto) {
    const refreshToken = refreshTokenDto.refreshToken;

    const refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
    );

    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not configured');
    }

    // Verify refresh token
    try {
      await this.jwtService.verifyAsync(refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Hash the refresh token
    const tokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    // Find token in database
    const storedToken =
      await this.refreshTokensRepository.findByTokenHash(tokenHash);

    if (!storedToken || storedToken.revoked_at) {
      throw new UnauthorizedException(
        'Refresh token is invalid or already revoked',
      );
    }

    // Revoke the refresh token
    await this.refreshTokensRepository.revokeById(storedToken.id);

    return {
      message: 'Logout successful',
    };
  }

}
