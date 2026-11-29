import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';
import { ActivityLogsService } from './activity-logs.service';

// Les journaux sont consultables par les administrateurs et gestionnaires.
@Controller('activity-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class ActivityLogsController {
  constructor(private readonly activityLogs: ActivityLogsService) {}

  // GET /activity-logs?page=1&limit=20&action=Connexion
  @Get()
  findAll(@Query('page') page?: string, @Query('limit') limit?: string, @Query('action') action?: string) {
    return this.activityLogs.findAll(page, limit, action);
  }
}
