
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { BackupService } from './backup.service';
import { RestoreBackupDto } from './dto/restore-backup.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Backup')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('backup')
export class BackupController {
  constructor(
    private readonly backupService: BackupService,
  ) {}

  @Get('export')
  @ApiOperation({ summary: 'Export user data as JSON backup' })
  @ApiResponse({ status: 200, description: 'Backup payload returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  exportBackup(@Req() req: any) {
    return this.backupService.exportBackup(req.user.userId);
  }

  @Post('restore')
  @ApiOperation({
    summary: 'Restore data from backup',
    description:
      'Replaces existing user data when confirm_replace is true. Use exported JSON from GET /backup/export.',
  })
  @ApiBody({ type: RestoreBackupDto })
  @ApiResponse({ status: 201, description: 'Backup restored.' })
  @ApiResponse({ status: 400, description: 'Invalid backup payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  restoreBackup(
    @Req() req: any,
    @Body() restoreDto: RestoreBackupDto,
  ) {
    return this.backupService.restoreBackup(req.user.userId, restoreDto);
  }
}