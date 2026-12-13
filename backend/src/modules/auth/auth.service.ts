// =============================================================================
// src/modules/auth/auth.service.ts
// =============================================================================
// SERVICE D'AUTHENTIFICATION & GESTION DU PREMIER DÉMARRAGE
//
// FONCTIONNALITÉS :
// 1. Initialisation initiale : vérifie si un compte administrateur existe déjà.
//    Si aucun admin n'existe, l'endpoint setupAdmin permet d'en créer un (et un seul).
// 2. Connexion sécurisée (signIn) : vérifie le mot de passe hashé (bcrypt),
//    le statut actif du compte et délivre un token JWT signé contenant l'ID et l'email.
// 3. Inscription publique (signUp) : attribue toujours le rôle EMPLOYE par défaut.
// 4. Consultation du profil (getMe) : retourne les informations de l'utilisateur connecté.
// =============================================================================

import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { registerDto } from './register.dto';
import { SetupAdminDto } from './setup-admin.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../users/user.entity';
import * as bcrypt from 'bcrypt';
import { loginDto } from './login.dto';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly authRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Vérifie si le système est initialisé (au moins un compte administrateur présent).
   * Retourne : { hasAdmin: boolean, initialized: boolean }
   */
  async getSetupStatus(): Promise<{ hasAdmin: boolean; initialized: boolean }> {
    const adminCount = await this.authRepository
      .createQueryBuilder('u')
      .where('u.role = :adminRole OR u.role = :adminFrRole', {
        adminRole: UserRole.ADMIN,
        adminFrRole: 'ADMINISTRATEUR',
      })
      .getCount();

    return {
      hasAdmin: adminCount > 0,
      initialized: adminCount > 0,
    };
  }

  /**
   * Crée le compte administrateur initial (Uniquement autorisé si aucun admin n'existe encore !).
   * Une fois le premier admin créé, cette méthode rejette toute tentative ultérieure.
   */
  async setupAdmin(dto: SetupAdminDto) {
    const { hasAdmin } = await this.getSetupStatus();
    if (hasAdmin) {
      throw new BadRequestException(
        "Le compte administrateur principal existe déjà. L'application ne nécessite qu'une simple connexion.",
      );
    }

    // Vérifier l'unicité de l'email et du nom d'utilisateur
    const existing = await this.authRepository.findOne({
      where: [{ email: dto.email }, { username: dto.username }],
    });
    if (existing) {
      throw new BadRequestException("Cet email ou nom d'utilisateur est déjà utilisé.");
    }

    // Hashage sécurisé du mot de passe avec sel (10 rounds)
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const adminUser = this.authRepository.create({
      fullname: dto.fullname,
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      role: UserRole.ADMIN,
      isActive: '1',
      // Ce compte est le propriétaire initial de l'application : le service
      // UsersService s'appuie sur cette valeur pour toujours le laisser actif.
      isPrimaryAdmin: true,
      tokenVersion: 0,
    });

    const saved = await this.authRepository.save(adminUser);

    // Génération du token JWT pour connecter directement l'administrateur
    const payload = {
      sub: saved.id,
      email: saved.email,
      role: saved.role,
      tokenVersion: saved.tokenVersion,
    };
    const token = await this.jwtService.signAsync(payload);

    const {
      password: _pwd,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = saved;
    return {
      message: 'Compte Administrateur Principal initialisé avec succès !',
      access_token: token,
      user: safeUser,
    };
  }

  /**
   * Inscription publique standard (crée toujours un compte EMPLOYE).
   */
  async signUp(dto: registerDto) {
    const existingEmail = await this.authRepository.findOne({
      where: { email: dto.email },
    });
    if (existingEmail) {
      throw new UnauthorizedException('Cette adresse email existe déjà');
    }

    const existingUsername = await this.authRepository.findOne({
      where: { username: dto.username },
    });
    if (existingUsername) {
      throw new UnauthorizedException("Ce nom d'utilisateur existe déjà");
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = this.authRepository.create({
      fullname: dto.fullname,
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      role: UserRole.EMPLOYE,
      isActive: '1',
    });
    const savedUser = await this.authRepository.save(user);
    const {
      password: _password,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = savedUser;
    return {
      message: 'Compte créé avec succès',
      user: safeUser,
    };
  }

  /**
   * Connexion avec email/username et mot de passe.
   * Retourne l'access_token JWT et le profil utilisateur.
   */
  async signIn(dto: loginDto) {
    const ident = dto.email;
    const findUser = await this.authRepository.findOne({
      where: [{ email: ident }, { username: ident }],
    });
    if (!findUser) {
      throw new UnauthorizedException('Identifiants incorrects');
    }
    if (findUser.isActive === '0') {
      throw new UnauthorizedException('Ce compte utilisateur a été désactivé');
    }

    const passwordValide = await bcrypt.compare(dto.password, findUser.password);
    if (!passwordValide) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    // Verrouiller la ligne rend l'incrément unique même si deux connexions
    // arrivent en même temps : le token de la version précédente sera rejeté.
    const tokenVersion = await this.authRepository.manager.transaction(
      async (manager) => {
        const usersRepository = manager.getRepository(User);
        const user = await usersRepository.findOne({
          where: { id: findUser.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!user || user.isActive === '0') {
          throw new UnauthorizedException(
            'Ce compte utilisateur est invalide ou désactivé',
          );
        }

        user.tokenVersion += 1;
        await usersRepository.save(user);
        return user.tokenVersion;
      },
    );

    const payload = {
      sub: findUser.id,
      email: findUser.email,
      role: findUser.role,
      tokenVersion,
    };
    const token = await this.jwtService.signAsync(payload);

    const {
      password: _pwd,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = findUser;
    return {
      message: 'Connexion réussie',
      access_token: token,
      user: safeUser,
    };
  }

  /**
   * Liste tous les utilisateurs (pour usage interne authentifié).
   */
  async allUsers() {
    return this.authRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.fullname',
        'user.username',
        'user.email',
        'user.role',
        'user.isActive',
      ])
      .orderBy('user.id', 'ASC')
      .getMany();
  }

  /**
   * Retourne les informations complètes de l'utilisateur actuellement connecté.
   */
  async getMe(userId: number) {
    if (userId === undefined || userId === null) {
      throw new UnauthorizedException(
        "L'identifiant de l'utilisateur n'est pas disponible dans le token",
      );
    }

    const user = await this.authRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const {
      password: _password,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = user;
    return safeUser;
  }
}
