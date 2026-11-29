// =============================================================================
// src/modules/suppliers/suppliers.controller.ts
// =============================================================================
// CONTRÔLEUR REST : Gestion des fournisseurs et prestataires
//
// RBAC STRICT CÔTÉ BACKEND :
// - Lecture et modification : ADMIN et MANAGER
// - Toutes les opérations : ADMIN et MANAGER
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
import { SuppliersService } from './suppliers.service';
import { SupplierDto } from './dto/supplier.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('suppliers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  create(@Body() input: SupplierDto) {
    return this.suppliersService.create(input);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  findAll() {
    return this.suppliersService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.suppliersService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: SupplierDto,
  ) {
    return this.suppliersService.update(id, input);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.suppliersService.remove(id);
  }
}
