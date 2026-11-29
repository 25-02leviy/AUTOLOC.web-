// =============================================================================
// src/modules/auth/auth.controller.ts
// =============================================================================
// CONTRÔLEUR D'AUTHENTIFICATION & GESTION DU CYCLE DE CONNEXION
//
// ENDPOINTS EXPOSÉS :
// 1. GET  /auth/setup-status  → Vérifie si un compte admin existe déjà (public)
// 2. POST /auth/setup-admin   → Crée le tout premier administrateur (public, 1 seule fois)
// 3. POST /auth/signIn        → Connexion avec identifiant/email et mot de passe (public)
// 4. POST /auth/signUp        → Inscription publique (rôle EMPLOYE par défaut)
// 5. GET  /auth/me            → Profil de l'utilisateur connecté (authentifié JWT)
// 6. GET  /auth/all           → Liste restreinte (authentifié avec rôles)
// =============================================================================

import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { registerDto } from './register.dto';
import { SetupAdminDto } from './setup-admin.dto';
import { AuthService } from './auth.service';
import { loginDto } from './login.dto';
import { JwtAuthGuard } from './guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

interface AuthenticatedRequest extends Request {
  user: { id: number; email: string; role: UserRole };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Vérifie si le système nécessite une initialisation d'administrateur.
   * Réponse : { hasAdmin: boolean, initialized: boolean }
   */
  @Get('setup-status')
  getSetupStatus() {
    return this.authService.getSetupStatus();
  }

  /**
   * Création du compte administrateur initial.
   * Ne fonctionne QUE si aucun compte administrateur n'existe encore.
   */
  @Post('setup-admin')
  setupAdmin(@Body() dto: SetupAdminDto) {
    return this.authService.setupAdmin(dto);
  }

  /**
   * Connexion au système.
   * Body : { "email": "admin@autoloc.com", "password": "..." }
   * (le champ "email" peut aussi être le nom d'utilisateur "username")
   */
  @Post('signIn')
  login(@Body() dto: loginDto) {
    return this.authService.signIn(dto);
  }

  /**
   * Alias de commodité pour les API REST standard (POST /auth/login)
   */
  @Post('login')
  loginAlias(@Body() dto: loginDto) {
    return this.authService.signIn(dto);
  }

  /**
   * Inscription publique standard (rôle EMPLOYE attribué d'office)
   */
  @Post('signUp')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  register(@Body() dto: registerDto) {
    return this.authService.signUp(dto);
  }

  /**
   * Retourne les données de la session courante (nécessite le token JWT)
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMe(@Req() req: AuthenticatedRequest) {
    return this.authService.getMe(req.user.id);
  }

  /**
   * Liste les comptes enregistrés (Admin uniquement)
   */
  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  allUsers() {
    return this.authService.allUsers();
  }
}
