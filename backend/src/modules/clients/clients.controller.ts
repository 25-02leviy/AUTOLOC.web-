// =============================================================================
// src/modules/clients/clients.controller.ts
// =============================================================================
//
// RBAC STRICT CÔTÉ BACKEND :
// - Lecture (GET)       : Accessible à ADMIN, MANAGER et EMPLOYE ("Consultation des clients")
// - Création (POST)     : Accessible à ADMIN et MANAGER ("Gestion des clients")
// - Modification (PATCH): Accessible à ADMIN et MANAGER
// - Suppression (DELETE): Réservée à l'ADMINISTRATEUR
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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { ClientQueryDto } from './dto/client-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  /**
   * Postman : POST http://localhost:3000/clients
   * Authorization : Bearer Token d'un utilisateur ADMIN ou MANAGER.
   * Body > raw > JSON :
   * {
   *   "name": "Jean Dupont",
   *   "Adresse": "123 rue Exemple",
   *   "NIF": 123456,
   *   "NoPermis": 789012,
   *   "email": "jean.dupont@example.com",
   *   "phone": "555-0100",
   *   "history": "Client depuis 2026"
   * }
   * dateEnregistrement est générée automatiquement.
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  create(@Body() input: CreateClientDto) {
    return this.clientsService.create(input);
  }

  /**
   * Consulter la liste des clients avec recherche, filtrage et pagination.
   * Rôles autorisés : ADMIN, MANAGER, EMPLOYE
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findAll(@Query() filters: ClientQueryDto) {
    return this.clientsService.findAll(filters);
  }

  /**
   * Consulter le dossier individuel d'un client.
   * Rôles autorisés : ADMIN, MANAGER, EMPLOYE
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findOne(id);
  }

  /**
   * Mettre à jour les informations d'un client.
   * Rôles autorisés : ADMIN, MANAGER
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateClientDto,
  ) {
    return this.clientsService.update(id, input);
  }

  /**
   * Supprimer définitivement la fiche d'un client.
   * Rôles autorisés : ADMIN uniquement
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.remove(id);
  }
}