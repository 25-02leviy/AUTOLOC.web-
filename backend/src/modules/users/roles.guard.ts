// =============================================================================
// src/modules/users/roles.guard.ts
// =============================================================================
// GARDE RBAC (Role-Based Access Control) STRICT CÔTÉ BACKEND
//
// OBJECTIF :
// Vérifier systématiquement les autorisations côté serveur.
// Comme spécifié dans les consignes du projet :
// "Les permissions devront être vérifiées côté backend. Le simple fait de masquer
// un bouton dans React ne constitue pas une protection suffisante."
//
// HIÉRARCHIE DES RÔLES :
// 1. ADMINISTRATEUR (ADMIN) : Accès complet à toutes les fonctionnalités et endpoints.
// 2. GESTIONNAIRE (MANAGER) : Gestion opérationnelle et dépenses, sans suppression de dépenses.
// 3. EMPLOYÉ (EMPLOYE)      : Prise de réservations, enregistrement locations/paiements.
// =============================================================================

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { UserRole } from './user.entity';

interface AuthenticatedRequest {
  user?: {
    id?: number;
    email?: string;
    role?: string;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Récupère les rôles requis déclarés avec @Roles(...) sur la méthode ou la classe
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Si aucune restriction de rôle n'est définie, la route est autorisée
    if (!requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const rawRole = request.user?.role?.trim().toUpperCase() || '';

    // Normalisation des rôles (supporte les variantes françaises et anglaises)
    const normalizeRole = (r: string): string => {
      if (r === 'ADMINISTRATEUR' || r === 'ADMIN') return 'ADMIN';
      if (r === 'GESTIONNAIRE' || r === 'MANAGER') return 'MANAGER';
      if (r === 'EMPLOYE' || r === 'EMPLOYÉ' || r === 'EMPLOYEE') return 'EMPLOYE';
      return r;
    };

    const currentRole = normalizeRole(rawRole);

    // Vérifie si l'utilisateur possède l'un des rôles requis
    const hasRole = requiredRoles.some((req) => {
      const normalizedReq = normalizeRole(req);

      // L'administrateur a tous les droits; le gestionnaire n'hérite que
      // des opérations opérationnelles et ne peut pas lire les rapports admin.
      if (currentRole === 'ADMIN') return true;

      // Si le rôle requis est MANAGER, un ADMIN ou un MANAGER y a accès
      if (normalizedReq === 'MANAGER' && (currentRole === 'MANAGER' || currentRole === 'ADMIN')) {
        return true;
      }

      // Les rôles doivent être explicitement listés sur chaque route.
      if (normalizedReq === 'EMPLOYE') {
        return currentRole === 'EMPLOYE';
      }

      // Correspondance exacte
      return currentRole === normalizedReq;
    });

    if (!hasRole) {
      throw new ForbiddenException(
        `Accès refusé : votre rôle (${rawRole || 'NON_DÉFINI'}) ne dispose pas des privilèges nécessaires pour exécuter cette opération.`,
      );
    }

    return true;
  }
}
