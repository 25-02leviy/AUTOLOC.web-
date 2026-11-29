// =============================================================================
// src/modules/vehicles/vehicles.service.ts
// =============================================================================
// SERVICE MÉTIER : Toute la logique de gestion des véhicules vit ici.
//
// Le service est la "cervelle" de l'application :
// - Il valide les règles métier (immatriculation unique, catégorie existante, etc.)
// - Il interagit avec la base de données via les Repository TypeORM.
// - Les contrôleurs et les tests unitaires s'appuient sur ce service.
//
// INJECTION DE DÉPENDANCE (@Injectable) :
// NestJS injecte automatiquement les Repository dans le constructeur grâce à
// @InjectRepository. On n'instancie JAMAIS soi-même un Repository.
// =============================================================================

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from './vehicle.entity';
import { Category } from '../categories/category.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class VehiclesService {
  constructor(
    // Repository pour les opérations CRUD sur la table "vehicle"
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,

    // Repository pour vérifier l'existence d'une catégorie lors de la création
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  // ---------------------------------------------------------------------------
  // CRÉER UN NOUVEAU VÉHICULE
  // Vérifie la catégorie, vérifie l'unicité de l'immatriculation,
  // construit l'entité puis la persiste en base.
  // ---------------------------------------------------------------------------
  async create(input: CreateVehicleDto): Promise<Vehicle> {
    // Vérification que la catégorie demandée existe bien en base
    const category = await this.findCategory(input.categoryId);

    // Vérification que l'immatriculation n'est pas déjà utilisée
    const existing = await this.vehicleRepo.findOne({
      where: { plateNumber: input.plateNumber },
    });
    if (existing) {
      throw new BadRequestException(
        `Un véhicule avec l'immatriculation "${input.plateNumber}" existe déjà.`,
      );
    }

    // Construction de l'objet entité à partir du DTO
    const vehicle = this.vehicleRepo.create({
      brand: input.brand,
      model: input.model,
      plateNumber: input.plateNumber,
      year: input.year,
      color: input.color,
      fuelType: input.fuelType,
      seatCount: input.seatCount ?? 5,
      dailyRate: input.dailyRate,
      mileage: input.mileage ?? 0,
      condition: input.condition ?? 'Excellent',
      status: input.status ?? 'DISPONIBLE',
      imageUrl: input.imageUrl!, // Chemin injecté par le contrôleur après multer
      category, // Relation TypeORM (objet Category complet, pas juste l'id)
    });

    // Sauvegarde en base MySQL
    return this.vehicleRepo.save(vehicle);
  }

  // ---------------------------------------------------------------------------
  // LISTER LES VÉHICULES (avec filtres optionnels)
  // On utilise QueryBuilder pour construire dynamiquement la requête SQL.
  // ---------------------------------------------------------------------------
  findAll(filters: VehicleQueryDto): Promise<Vehicle[]> {
    const query = this.vehicleRepo
      .createQueryBuilder('vehicle')
      // Charge la relation category dans la même requête (JOIN)
      .leftJoinAndSelect('vehicle.category', 'category');

    // Filtre textuel sur la marque ou le modèle (insensible à la casse)
    if (filters.search) {
      query.andWhere(
        '(LOWER(vehicle.brand) LIKE LOWER(:s) OR LOWER(vehicle.model) LIKE LOWER(:s))',
        { s: `%${filters.search}%` },
      );
    }

    // Filtre par catégorie
    if (filters.categoryId !== undefined) {
      query.andWhere('category.id = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    // Filtre par statut exact (DISPONIBLE, LOUE, etc.)
    if (filters.status) {
      query.andWhere('vehicle.status = :status', { status: filters.status });
    }

    // Filtre par tarif journalier minimum
    if (filters.minRate !== undefined) {
      query.andWhere('vehicle.dailyRate >= :minRate', {
        minRate: filters.minRate,
      });
    }

    // Filtre par tarif journalier maximum
    if (filters.maxRate !== undefined) {
      query.andWhere('vehicle.dailyRate <= :maxRate', {
        maxRate: filters.maxRate,
      });
    }

    // Tri alphabétique par marque puis modèle
    return query
      .orderBy('vehicle.brand', 'ASC')
      .addOrderBy('vehicle.model', 'ASC')
      .getMany();
  }

  // ---------------------------------------------------------------------------
  // TROUVER UN VÉHICULE PAR SON ID
  // Lance une NotFoundException si le véhicule n'existe pas.
  // ---------------------------------------------------------------------------
  async findOne(id: number): Promise<Vehicle> {
    const vehicle = await this.vehicleRepo.findOne({
      where: { id },
      relations: { category: true }, // Charge la catégorie liée
    });
    if (!vehicle) {
      throw new NotFoundException(`Véhicule #${id} introuvable.`);
    }
    return vehicle;
  }

  // ---------------------------------------------------------------------------
  // METTRE À JOUR UN VÉHICULE (PATCH partiel)
  // Seuls les champs fournis dans le body sont modifiés.
  // ---------------------------------------------------------------------------
  async update(id: number, input: UpdateVehicleDto): Promise<Vehicle> {
    // Récupère le véhicule existant (lève 404 si absent)
    const vehicle = await this.findOne(id);

    // Si l'immatriculation change, vérifie que la nouvelle n'est pas déjà prise
    if (input.plateNumber && input.plateNumber !== vehicle.plateNumber) {
      const conflict = await this.vehicleRepo.findOne({
        where: { plateNumber: input.plateNumber },
      });
      if (conflict) {
        throw new BadRequestException(
          `L'immatriculation "${input.plateNumber}" est déjà attribuée.`,
        );
      }
    }

    // Si la catégorie change, vérifie que la nouvelle catégorie existe
    if (input.categoryId !== undefined) {
      vehicle.category = await this.findCategory(input.categoryId);
    }

    // Applique chaque modification uniquement si le champ est présent dans input
    if (input.brand !== undefined) vehicle.brand = input.brand;
    if (input.model !== undefined) vehicle.model = input.model;
    if (input.plateNumber !== undefined) vehicle.plateNumber = input.plateNumber;
    if (input.year !== undefined) vehicle.year = input.year;
    if (input.color !== undefined) vehicle.color = input.color;
    if (input.fuelType !== undefined) vehicle.fuelType = input.fuelType;
    if (input.seatCount !== undefined) vehicle.seatCount = input.seatCount;
    if (input.dailyRate !== undefined) vehicle.dailyRate = input.dailyRate;
    if (input.mileage !== undefined) vehicle.mileage = input.mileage;
    if (input.condition !== undefined) vehicle.condition = input.condition;
    if (input.status !== undefined) vehicle.status = input.status;
    if (input.imageUrl !== undefined) vehicle.imageUrl = input.imageUrl;

    return this.vehicleRepo.save(vehicle);
  }

  // ---------------------------------------------------------------------------
  // SUPPRIMER UN VÉHICULE
  // Règle métier : un véhicule actuellement LOUE ne peut pas être supprimé.
  // La photo liée est également supprimée du disque.
  // ---------------------------------------------------------------------------
  async remove(id: number): Promise<void> {
    const vehicle = await this.findOne(id);

    // Règle métier : interdiction de supprimer un véhicule en cours de location
    if (vehicle.status === 'LOUE') {
      throw new BadRequestException(
        'Impossible de supprimer un véhicule actuellement en location.',
      );
    }

    // Suppression physique de la photo sur le disque serveur
    if (vehicle.imageUrl) {
      const filePath = path.join(process.cwd(), vehicle.imageUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await this.vehicleRepo.remove(vehicle);
  }

  // ---------------------------------------------------------------------------
  // MÉTHODE PRIVÉE : Trouver une catégorie par son id
  // Factorisation du code répété entre create() et update().
  // ---------------------------------------------------------------------------
  private async findCategory(id: number): Promise<Category> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) {
      throw new BadRequestException(
        `Catégorie #${id} introuvable. Créez d'abord la catégorie.`,
      );
    }
    return category;
  }
}
