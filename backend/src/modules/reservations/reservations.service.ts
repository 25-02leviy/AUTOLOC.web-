// =============================================================================
// src/modules/reservations/reservations.service.ts
// =============================================================================
// SERVICE MÉTIER : Réservations de véhicules
//
// RÈGLE MÉTIER CRITIQUE :
// Vérification stricte de la disponibilité d'un véhicule avant création
// ou confirmation d'une réservation 
// =============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation, ReservationStatus } from './reservation.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';
import { Vehicle, VehicleStatus } from '../vehicles/vehicle.entity';
import { Client } from '../clients/client.entity';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepo: Repository<Reservation>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
  ) {}

  /**
   * Vérifie si un véhicule est disponible sur une plage de dates donnée.
   * Un véhicule n'est PAS disponible si :
   * 1. Son statut actuel est EN_MAINTENANCE.
   * 2. Il a déjà une réservation CONFIRMEE qui chevauche les dates demandées.
   */
  async checkVehicleAvailability(
    vehicleId: number,
    startDate: string,
    endDate: string,
    excludeReservationId?: number,
  ): Promise<boolean> {
    const vehicle = await this.vehicleRepo.findOne({ where: { id: vehicleId } });
    if (!vehicle) {
      throw new NotFoundException('Véhicule introuvable.');
    }
    if (vehicle.status === VehicleStatus.EN_MAINTENANCE) {
      return false;
    }

    // Requête de chevauchement de dates
    const qb = this.reservationRepo
      .createQueryBuilder('r')
      .where('r.vehicle_id = :vehicleId', { vehicleId })
      .andWhere('r.status IN (:...activeStatuses)', {
        activeStatuses: [ReservationStatus.CONFIRMEE, ReservationStatus.EN_ATTENTE],
      })
      .andWhere(
        '((r.startDate <= :endDate AND r.endDate >= :startDate))',
        { startDate, endDate },
      );

    if (excludeReservationId) {
      qb.andWhere('r.id != :excludeId', { excludeId: excludeReservationId });
    }

    const conflicting = await qb.getCount();
    return conflicting === 0;
  }

  /**
   * Créer une nouvelle demande de réservation.
   */
  async create(dto: CreateReservationDto): Promise<Reservation> {
    if (dto.status === ReservationStatus.CONVERTIE) {
      throw new BadRequestException(
        'Une réservation ne peut être marquée convertie qu’en créant son contrat de location.',
      );
    }

    // Vérification du client
    const client = await this.clientRepo.findOne({ where: { id: dto.clientId } });
    if (!client) {
      throw new NotFoundException('Client introuvable.');
    }

    // Vérification du véhicule
    const vehicle = await this.vehicleRepo.findOne({ where: { id: dto.vehicleId } });
    if (!vehicle) {
      throw new NotFoundException('Véhicule introuvable.');
    }

    // Validation chronologique des dates
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (end < start) {
      throw new BadRequestException('La date de fin ne peut pas précéder la date de début.');
    }

    // Vérification de la disponibilité
    const isAvailable = await this.checkVehicleAvailability(
      dto.vehicleId,
      dto.startDate,
      dto.endDate,
    );
    if (!isAvailable) {
      throw new BadRequestException(
        'Le véhicule sélectionné est indisponible ou déjà réservé sur cette période.',
      );
    }

    // Calcul automatique du montant estimé si non fourni
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    const estimated = dto.estimatedAmount ?? Number((diffDays * dto.dailyRate).toFixed(2));

    const reservation = this.reservationRepo.create({
      ...dto,
      estimatedAmount: estimated,
      status: dto.status ?? ReservationStatus.EN_ATTENTE,
    });

    return this.reservationRepo.save(reservation);
  }

  /**
   * Récupérer toutes les réservations avec recherche, filtres et pagination.
   */
  async findAll(query: ReservationQueryDto) {
    const { search, status, clientId, vehicleId, page = 1, limit = 20 } = query;
    const qb = this.reservationRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.client', 'client')
      .leftJoinAndSelect('r.vehicle', 'vehicle')
      .orderBy('r.createdAt', 'DESC');

    if (status) {
      qb.andWhere('r.status = :status', { status });
    }

    if (clientId) {
      qb.andWhere('r.client_id = :clientId', { clientId });
    }

    if (vehicleId) {
      qb.andWhere('r.vehicle_id = :vehicleId', { vehicleId });
    }

    if (search) {
      qb.andWhere(
        '(client.name LIKE :search OR client.email LIKE :search OR vehicle.brand LIKE :search OR vehicle.model LIKE :search OR vehicle.plateNumber LIKE :search)',
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit);

    const [items, total] = await qb.getManyAndCount();
    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Consulter une réservation par son identifiant.
   */
  async findOne(id: number): Promise<Reservation> {
    const res = await this.reservationRepo.findOne({ where: { id } });
    if (!res) {
      throw new NotFoundException(`Réservation #${id} introuvable.`);
    }
    return res;
  }

  /**
   * Modifier une réservation (ou changer son statut : CONFIRMEE, ANNULEE).
   */
  async update(id: number, dto: UpdateReservationDto): Promise<Reservation> {
    const reservation = await this.findOne(id);

    if (dto.status === ReservationStatus.CONVERTIE) {
      throw new BadRequestException(
        'Une réservation ne peut être marquée convertie qu’en créant son contrat de location.',
      );
    }
    if (reservation.status === ReservationStatus.CONVERTIE) {
      throw new BadRequestException(
        'Une réservation convertie ne peut plus être modifiée.',
      );
    }

    const startDate = dto.startDate || reservation.startDate;
    const endDate = dto.endDate || reservation.endDate;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      throw new BadRequestException('La date de fin ne peut pas précéder la date de début.');
    }

    // Si on confirme la réservation, vérifier à nouveau la disponibilité du véhicule
    if (dto.status === ReservationStatus.CONFIRMEE) {
      const start = dto.startDate || reservation.startDate;
      const end = dto.endDate || reservation.endDate;
      const vehId = dto.vehicleId || reservation.vehicleId;

      const isAvailable = await this.checkVehicleAvailability(vehId, start, end, id);
      if (!isAvailable) {
        throw new BadRequestException(
          'Impossible de confirmer : le véhicule est indisponible ou déjà réservé sur ces dates.',
        );
      }
    }

    Object.assign(reservation, dto);
    if (dto.startDate || dto.endDate || dto.dailyRate !== undefined) {
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      reservation.estimatedAmount = Number((diffDays * Number(dto.dailyRate ?? reservation.dailyRate)).toFixed(2));
    }
    return this.reservationRepo.save(reservation);
  }

  /**
   * Supprimer une réservation.
   */
  async remove(id: number): Promise<{ message: string }> {
    const reservation = await this.findOne(id);
    if (reservation.status === ReservationStatus.CONVERTIE) {
      throw new BadRequestException(
        'Une réservation convertie ne peut pas être supprimée.',
      );
    }
    await this.reservationRepo.remove(reservation);
    return { message: `Réservation #${id} supprimée avec succès.` };
  }
}
