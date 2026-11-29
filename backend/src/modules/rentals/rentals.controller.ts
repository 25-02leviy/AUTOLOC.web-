// =============================================================================
// src/modules/rentals/rentals.controller.ts
// =============================================================================
//
// RBAC STRICT CÔTÉ BACKEND :
// - Lecture (GET)       : ADMIN, MANAGER, EMPLOYE
// - Création (POST)     : ADMIN, MANAGER, EMPLOYE ("Enregistrement des locations")
// - Modification (PATCH): ADMIN, MANAGER, EMPLOYE ("Enregistrer le retour d'un véhicule")
// =============================================================================

import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RentalsService } from './rentals.service';
import { CreateRentalDto } from './dto/create-rental.dto';
import { UpdateRentalDto } from './dto/update-rental.dto';
import { RentalQueryDto } from './dto/rental-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('rentals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RentalsController {
  constructor(private readonly rentalsService: RentalsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  create(@Body() dto: CreateRentalDto) {
    return this.rentalsService.create(dto);
  }

  //route et entree sur postman
  

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findAll(@Query() query: RentalQueryDto) {
    return this.rentalsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.rentalsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRentalDto,
  ) {
    return this.rentalsService.update(id, dto);
  }
}
