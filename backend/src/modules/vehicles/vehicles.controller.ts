// =============================================================================
// src/modules/vehicles/vehicles.controller.ts
// =============================================================================
// CONTRÔLEUR REST : Expose les routes HTTP du module véhicules.
//
// Le contrôleur est la "porte d'entrée" HTTP : il reçoit les requêtes,
// délègue la logique au Service, et retourne la réponse JSON.
//
// ROUTES EXPOSÉES :
//   POST   /vehicles         → Créer un véhicule (avec upload photo obligatoire)
//   GET    /vehicles         → Lister (avec filtres query string)
//   GET    /vehicles/:id     → Lire un véhicule
//   PATCH  /vehicles/:id     → Modifier partiellement (photo optionnelle)
//   DELETE /vehicles/:id     → Supprimer (interdit si LOUE)
//
// UPLOAD D'IMAGE (multer) :
// La photo est reçue dans le champ "image" du formulaire multipart/form-data.
// Elle est sauvegardée dans /uploads/vehicles/ sur le serveur.
// Le chemin relatif est ensuite stocké en base dans vehicle.imageUrl.
//
// RBAC (Contrôle d'Accès par Rôles) :
// @Roles(ADMIN, MANAGER) → seuls les admins et managers peuvent créer/modifier/supprimer.
// La lecture (GET) est ouverte à tous les utilisateurs authentifiés.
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
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Res,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import { UserRole } from '../users/user.entity';
import { Roles } from '../users/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';

// Interface pour typer le fichier Multer sans dépendre de @types/multer externe
interface UploadedMulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
  buffer?: Buffer;
}

// ---------------------------------------------------------------------------
// CONFIGURATION MULTER : stockage disque des photos de véhicules
// ---------------------------------------------------------------------------
const multerConfig = {
  storage: diskStorage({
    destination: './uploads/vehicles',
    filename: (req, file, callback) => {
      const uniqueName = `${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;
      callback(null, uniqueName);
    },
  }),
  fileFilter: (req: any, file: UploadedMulterFile, callback: Function) => {
    const allowed = /\.(jpg|jpeg|png|webp)$/i;
    if (!allowed.test(extname(file.originalname))) {
      return callback(
        new BadRequestException(
          'Seuls les fichiers .jpg, .jpeg, .png et .webp sont acceptés.',
        ),
        false,
      );
    }
    callback(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
};

@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  /**
   * Postman : POST http://localhost:3000/vehicles
   * Authorization : Bearer Token d'un utilisateur ADMIN ou MANAGER.
   * Body > form-data (pas raw JSON, car une photo est obligatoire) :
   *   brand       = Toyota
   *   model       = Corolla
   *   plateNumber = ABC-123
   *   year        = 2024
   *   color       = Blanc
   *   fuelType    = Essence (Essence, Diesel, Hybride ou Electrique)
   *   seatCount   = 5
   *   dailyRate   = 75
   *   mileage     = 0
   *   condition   = Excellent (facultatif)
   *   status      = DISPONIBLE (facultatif)
   *   categoryId  = 1 (doit correspondre à une catégorie existante)
   *   image       = sélectionner un fichier .jpg, .jpeg, .png ou .webp (max. 5 Mo)
   * Ne pas envoyer imageUrl : le serveur la renseigne après l'upload.
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseInterceptors(FileInterceptor('image', multerConfig))
  async create(
    @Body() body: CreateVehicleDto,
    @UploadedFile() file: UploadedMulterFile,
  ) {
    if (!file) {
      throw new BadRequestException(
        "La photo du véhicule est obligatoire. Ajoutez un fichier dans le champ 'image'.",
      );
    }
    body.imageUrl = `uploads/vehicles/${file.filename}`;
    return this.vehiclesService.create(body);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findAll(@Query() filters: VehicleQueryDto) {
    return this.vehiclesService.findAll(filters);
  }

  // Distribution publique de l'image (accessible sans JWT pour les balises <img>)
  @Get('image/:filename')
  serveImage(@Param('filename') filename: string, @Res() res: any) {
    res.sendFile(filename, { root: './uploads/vehicles' });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseInterceptors(FileInterceptor('image', multerConfig))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateVehicleDto,
    @UploadedFile() file?: UploadedMulterFile,
  ) {
    if (file) {
      body.imageUrl = `uploads/vehicles/${file.filename}`;
    }
    return this.vehiclesService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.remove(id);
  }
}
