// =============================================================================
// src/modules/categories/categories.controller.ts
// =============================================================================
//
// RBAC STRICT CÔTÉ BACKEND :
// - Lecture (GET)       : Ouverte à tous les rôles authentifiés (ADMIN, MANAGER, EMPLOYE)
// - Création (POST)     : ADMIN et MANAGER ("Gestion des catégories")
// - Modification (PATCH): ADMIN et MANAGER
// - Suppression (DELETE): ADMIN ("Supprimer un utilisateur / règle de gestion stricte")
// =============================================================================

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dto/category.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  create(@Body() input: CategoryDto) {
    return this.categoriesService.create(input);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findAll() {
    return this.categoriesService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CategoryDto,
  ) {
    return this.categoriesService.update(id, input);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.remove(id);
  }
}
