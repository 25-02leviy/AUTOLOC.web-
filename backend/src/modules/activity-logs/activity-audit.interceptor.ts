import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { mergeMap, Observable } from 'rxjs';
import { ActivityLogsService } from './activity-logs.service';

interface RequestWithActor extends Request {
  user?: { id: number };
}

const RESOURCE_LABELS: Record<string, string> = {
  auth: 'Authentification',
  users: 'utilisateur',
  clients: 'client',
  vehicles: 'véhicule',
  categories: 'catégorie',
  reservations: 'réservation',
  rentals: 'location',
  payments: 'paiement',
  expenses: 'dépense',
  suppliers: 'fournisseur',
};

@Injectable()
export class ActivityAuditInterceptor implements NestInterceptor {
  constructor(private readonly activityLogs: ActivityLogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    const method = request.method.toUpperCase();
    const segments = String(request.originalUrl || request.url)
      .split('?')[0]
      .split('/')
      .filter(Boolean);
    const resource = segments.find((segment) =>
      Object.prototype.hasOwnProperty.call(RESOURCE_LABELS, segment),
    );
    const isLogin =
      method === 'POST' &&
      segments[0] === 'auth' &&
      ['login', 'signin'].includes((segments[1] || '').toLowerCase());
    const isMutation = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method);

    if (!isLogin && (!isMutation || !resource)) {
      return next.handle();
    }

    return next.handle().pipe(
      mergeMap(
        async (result: { id?: number; user?: { id?: number } } | undefined) => {
          const resourceLabel = resource
            ? RESOURCE_LABELS[resource]
            : 'session';
          const reservationCancelled =
            resource === 'reservations' &&
            method === 'PATCH' &&
            (request.body as { status?: string } | undefined)?.status ===
              'ANNULEE';
          const action = isLogin
            ? 'Connexion'
            : reservationCancelled
              ? 'Annulation réservation'
              : `${this.actionFor(method)} ${resourceLabel}`;
          const targetId = result?.id;

          await this.activityLogs.record({
            userId: request.user?.id ?? result?.user?.id ?? null,
            action,
            details: isLogin
              ? 'Connexion réussie.'
              : `${action}${targetId ? ` #${targetId}` : ''}.`,
            ipAddress: request.ip,
          });

          return result;
        },
      ),
    );
  }

  private actionFor(method: string): string {
    switch (method) {
      case 'POST':
        return 'Création';
      case 'PATCH':
      case 'PUT':
        return 'Modification';
      case 'DELETE':
        return 'Suppression';
      default:
        return 'Action';
    }
  }
}
