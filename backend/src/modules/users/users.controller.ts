import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { UserRole } from './user.entity';
import { UsersService } from './users.service';

interface RequestWithUser extends Request {
  user: { id: number; email: string; role: UserRole };
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /*
   * Postman : POST http://localhost:3000/users — Admin uniquement.
   * Authorization : Bearer Token du compte Admin.
   * Body > raw > JSON :
   * {
   *   "fullname": "Alice Martin",
   *   "username": "alice",
   *   "email": "alice@example.com",
   *   "password": "MotDePasse123",
   *   "role": "EMPLOYE"
   * }
   * role facultatif : ADMIN, MANAGER ou EMPLOYE (EMPLOYE par défaut).
   */
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() input: CreateUserDto) {
    return this.usersService.create(input);
  }

  /*
   * Postman : GET http://localhost:3000/users — Admin, Manager, Employé ou User.
   * Authorization : Bearer Token obtenu par POST /auth/signIn.
   * Aucun body JSON.
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  /*
   * Postman : PATCH http://localhost:3000/users/1 — Admin uniquement.
   * Authorization : Bearer Token. Body > raw > JS  ON :
   * {
   *   "fullname": "Alice Martin",
   *   "email": "alice.martin@example.com"
   * }
   * L'administrateur peut modifier les coordonnées, le rôle, le mot de passe
   * et le statut ("1" actif, "0" désactivé).
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateUserDto,
    @Req() request: RequestWithUser,
  ) {
    return this.usersService.update(id, input, request.user.role);
  }

  /*
   * Postman : DELETE http://localhost:3000/users/1 — Admin uniquement.
   * Authorization : Bearer Token. Remplacer 1 par l'identifiant.
   * Aucun body JSON.
   */
  @Patch(':id/toggle-active')
  @Roles(UserRole.ADMIN)
  toggleActive(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.toggleActive(id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}
