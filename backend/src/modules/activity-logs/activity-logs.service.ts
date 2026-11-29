import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './activity-log.entity';

@Injectable()
export class ActivityLogsService {
  constructor(@InjectRepository(ActivityLog) private readonly logs: Repository<ActivityLog>) {}

  record(input: {
    userId?: number | null;
    action: string;
    details: string;
    ipAddress?: string | null;
  }): Promise<ActivityLog> {
    return this.logs.save(
      this.logs.create({
        ...input,
        userId: input.userId ?? null,
        ipAddress: input.ipAddress ?? null,
      }),
    );
  }

  // La sélection explicite empêche d'inclure le hash du mot de passe du compte lié.
  async findAll(pageValue = '1', limitValue = '20', action?: string) {
    const page = Math.max(1, Number.parseInt(pageValue || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(limitValue || '20', 10) || 20));
    const query = this.logs.createQueryBuilder('log')
      .leftJoin('log.user', 'user')
      .select(['log.id', 'log.userId', 'log.action', 'log.details', 'log.ipAddress', 'log.createdAt'])
      .addSelect(['user.id', 'user.fullname', 'user.username'])
      .orderBy('log.createdAt', 'DESC');
    if (action?.trim()) query.andWhere('log.action LIKE :action', { action: `%${action.trim()}%` });
    const [items, total] = await query.skip((page - 1) * limit).take(limit).getManyAndCount();
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
