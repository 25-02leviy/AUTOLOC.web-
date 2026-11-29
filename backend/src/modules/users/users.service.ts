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
    await this.usersRepository.remove(user);
  }

  async toggleActive(id: number): Promise<{ message: string; isActive: '0' | '1' }> {
    const user = await this.findEntity(id);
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

  private withoutPassword(user: User): SafeUser {
    const {
      password: _password,
      tokenVersion: _tokenVersion,
      ...safeUser
    } = user;
    return safeUser;
  }
}
