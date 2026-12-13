import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserRole } from './user.entity';

type SafeUser = Omit<User, 'password' | 'tokenVersion'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(input: CreateUserDto): Promise<SafeUser> {
    const existingEmail = await this.usersRepository.findOne({
      where: { email: input.email },
    });
    if (existingEmail) {
      throw new BadRequestException('Cette adresse email existe deja');
    }

    const existingUsername = await this.usersRepository.findOne({
      where: { username: input.username },
    });
    if (existingUsername) {
      throw new BadRequestException('Ce nom utilisateur existe deja');
    }

    const user = this.usersRepository.create({
      fullname: input.fullname,
      username: input.username,
      email: input.email,
      password: await bcrypt.hash(input.password, 10),
      role: input.role ?? UserRole.EMPLOYE,
    });
    const saved = await this.usersRepository.save(user);
    return this.withoutPassword(saved);
  }

  findAll(): Promise<SafeUser[]> {
    return this.usersRepository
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

  async findOne(id: number): Promise<SafeUser> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Utilisateur ${id} introuvable`);
    }
    return this.withoutPassword(user);
  }

  async update(
    id: number,
    input: UpdateUserDto,
    actorRole: UserRole,
  ): Promise<SafeUser> {
    const user = await this.findEntity(id);

    // RÈGLE DU COMPTE PRINCIPAL : le tout premier administrateur doit rester
    // actif. La vérification est côté serveur, donc elle reste valable même
    // si quelqu'un modifie l'interface React ou appelle l'API directement.
    if (await this.isPrimaryAdmin(user) && input.isActive === '0') {
      throw new ForbiddenException(
        'Le compte administrateur principal ne peut pas être désactivé.',
      );
    }

    // Manager peut modifier les coordonnées, mais pas les permissions,
    // le mot de passe ou l'état du compte.
    if (
      actorRole !== UserRole.ADMIN &&
      (input.role !== undefined ||
        input.password !== undefined ||
        input.isActive !== undefined)
    ) {
      throw new ForbiddenException(
        'Seul un administrateur peut modifier le rôle, le mot de passe ou le statut',
      );
    }

    if (input.fullname !== undefined) user.fullname = input.fullname;
    if (input.username !== undefined) user.username = input.username;
    if (input.email !== undefined) user.email = input.email;
    if (input.role !== undefined) user.role = input.role;
    if (input.isActive !== undefined) user.isActive = input.isActive;
    if (input.password !== undefined) {
      user.password = await bcrypt.hash(input.password, 10);
    }

    return this.withoutPassword(await this.usersRepository.save(user));
  }

  async remove(id: number): Promise<void> {
    const user = await this.findEntity(id);
    // Même protection pour DELETE : ne jamais pouvoir perdre le compte créé
    // au premier lancement de l'application.
    if (await this.isPrimaryAdmin(user)) {
      throw new ForbiddenException(
        'Le compte administrateur principal ne peut pas être supprimé.',
      );
    }
    await this.usersRepository.remove(user);
  }

  async toggleActive(id: number): Promise<{ message: string; isActive: '0' | '1' }> {
    const user = await this.findEntity(id);
    // Le bouton d'activation/désactivation utilise aussi cette méthode :
    // bloquer ici évite de contourner la règle définie dans update().
    if (await this.isPrimaryAdmin(user) && user.isActive === '1') {
      throw new ForbiddenException(
        'Le compte administrateur principal doit rester actif.',
      );
    }
    user.isActive = user.isActive === '1' ? '0' : '1';
    const updatedUser = await this.usersRepository.save(user);

    return {
      message:
        updatedUser.isActive === '1'
          ? 'Utilisateur active avec succes'
          : 'Utilisateur desactive avec succes',
      isActive: updatedUser.isActive,
    };
  }

  async findAllForReadOnlyAccess(): Promise<SafeUser[]> {
    return this.findAll();
  }

  private async findEntity(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Utilisateur ${id} introuvable`);
    }
    return user;
  }

  /**
   * Compatibilité avec les bases déjà créées avant l'ajout de isPrimaryAdmin :
   * si aucun compte n'est marqué, le plus ancien administrateur est protégé.
   * Dès la prochaine création initiale, isPrimaryAdmin devient la référence.
   */
  private async isPrimaryAdmin(user: User): Promise<boolean> {
    if (user.isPrimaryAdmin) return true;

    const markedAdmin = await this.usersRepository.findOne({
      where: { isPrimaryAdmin: true },
    });
    if (markedAdmin) return false;

    const oldestAdmin = await this.usersRepository.findOne({
      where: { role: UserRole.ADMIN },
      order: { id: 'ASC' },
    });
    return oldestAdmin?.id === user.id;
  }

  private withoutPassword(user: User): SafeUser {
    const {
      password: _password,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = user;
    return safeUser;
  }
}
