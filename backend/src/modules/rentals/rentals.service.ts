// =============================================================================
// src/modules/rentals/rentals.service.ts
// =============================================================================
//
// RÈGLE MÉTIER CRITIQUE :
// "Le système devra empêcher deux locations simultanées incompatibles pour un
// même véhicule."
// =============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Rental, RentalStatus } from './rental.entity';
import { CreateRentalDto } from './dto/create-rental.dto';
import { UpdateRentalDto } from './dto/update-rental.dto';
import { RentalQueryDto } from './dto/rental-query.dto';
import { Vehicle, VehicleStatus } from '../vehicles/vehicle.entity';
import { Client } from '../clients/client.entity';
import { Reservation, ReservationStatus } from '../reservations/reservation.entity';

@Injectable()
export class RentalsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Rental)
    private readonly rentalRepo: Repository<Rental>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
  ) {}

  /**
   * Créer un contrat de location effectif.
   */
  async create(dto: CreateRentalDto): Promise<Rental> {
    // Vérifier les dates avant tout accès/écriture et calculer le tarif du contrat.
    const start = new Date(dto.startDate);
    const end = new Date(dto.expectedEndDate);
    if (end < start) {
      throw new BadRequestException('La date de retour ne peut pas être antérieure à la date de départ.');
    }

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    const total = dto.totalAmount ?? Number((diffDays * dto.dailyRate).toFixed(3));

    // Garder le contrat, la réservation et le véhicule cohérents si une écriture échoue.
    return this.dataSource.transaction(async (manager) => {
      const clientRepo = manager.getRepository(Client);
      const vehicleRepo = manager.getRepository(Vehicle);
      const reservationRepo = manager.getRepository(Reservation);
      const rentalRepo = manager.getRepository(Rental);

      const client = await clientRepo.findOne({ where: { id: dto.clientId } });
      if (!client) {
        throw new NotFoundException('Client introuvable.');
      }

      const vehicle = await vehicleRepo.findOne({
        where: { id: dto.vehicleId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!vehicle) {
        throw new NotFoundException('Véhicule introuvable.');
      }

      if (vehicle.status === VehicleStatus.EN_MAINTENANCE) {
        throw new BadRequestException(
          `Le véhicule ${vehicle.brand} ${vehicle.model} est actuellement en maintenance technique.`,
        );
      }

      let reservation: Reservation | null = null;
      if (dto.reservationId !== undefined) {
        // reservationId signifie ici "convertir cette réservation", pas seulement la référencer.
        // Une réservation ne peut être convertie qu'une fois et pour son client/véhicule.
        reservation = await reservationRepo.findOne({
          where: { id: dto.reservationId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!reservation) {
          throw new NotFoundException(
            `Réservation #${dto.reservationId} introuvable.`,
          );
        }
        if (reservation.status !== ReservationStatus.CONFIRMEE) {
          throw new BadRequestException(
            'Seule une réservation confirmée peut être convertie en location.',
          );
        }
        if (
          reservation.clientId !== dto.clientId ||
          reservation.vehicleId !== dto.vehicleId
        ) {
          throw new BadRequestException(
            'La réservation ne correspond pas au client et au véhicule indiqués.',
          );
        }
        if (
          dto.startDate < reservation.startDate ||
          dto.expectedEndDate > reservation.endDate
        ) {
          throw new BadRequestException(
            'Les dates de location doivent être comprises dans la période de la réservation.',
          );
        }
      }

      // Le statut LOUE décrit l'état courant; les dates déterminent les conflits réels.
      // Deux périodes se chevauchent si le contrat existant commence avant la fin demandée
      // et se termine après le début demandé.
      const activeRental = await rentalRepo
        .createQueryBuilder('r')
        .where('r.vehicle_id = :vehicleId', { vehicleId: dto.vehicleId })
        .andWhere('r.status IN (:...activeStatuses)', {
          activeStatuses: [RentalStatus.EN_COURS, RentalStatus.EN_RETARD],
        })
        .andWhere(
          'r.startDate <= :endDate AND r.expectedEndDate >= :startDate',
          { startDate: dto.startDate, endDate: dto.expectedEndDate },
        )
        .getOne();
      if (activeRental) {
        throw new BadRequestException(
          'Ce véhicule fait déjà l’objet d’un contrat de location actif sur cette période.',
        );
      }

      const reservationConflicts = reservationRepo
        .createQueryBuilder('r')
        .where('r.vehicle_id = :vehicleId', { vehicleId: dto.vehicleId })
        .andWhere('r.status IN (:...activeStatuses)', {
          activeStatuses: [
            ReservationStatus.CONFIRMEE,
            ReservationStatus.EN_ATTENTE,
          ],
        })
        .andWhere('r.startDate <= :endDate AND r.endDate >= :startDate', {
          startDate: dto.startDate,
          endDate: dto.expectedEndDate,
        });
      if (dto.reservationId !== undefined) {
        // Exclure la réservation que cette location est précisément en train de convertir.
        reservationConflicts.andWhere('r.id != :reservationId', {
          reservationId: dto.reservationId,
        });
      }
      if (await reservationConflicts.getCount()) {
        throw new BadRequestException(
          'Le véhicule a déjà une réservation sur cette période.',
        );
      }

      const rental = rentalRepo.create({
        ...dto,
        totalAmount: total,
        paidAmount: 0,
        status: RentalStatus.EN_COURS,
      });
      const saved = await rentalRepo.save(rental);

      if (reservation) {
        // Cette mise à jour est dans la même transaction que le contrat de location.
        reservation.status = ReservationStatus.CONVERTIE;
        await reservationRepo.save(reservation);
      }

      vehicle.status = VehicleStatus.LOUE;
      vehicle.mileage = dto.startMileage;
      await vehicleRepo.save(vehicle);

      return saved;
    });
  }

  /**
   * Lister les locations avec filtres et pagination.
   */
  async findAll(query: RentalQueryDto) {
    const { search, status, clientId, vehicleId, page = 1, limit = 20 } = query;
    const qb = this.rentalRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.client', 'client')
      .leftJoinAndSelect('r.vehicle', 'vehicle')
      .leftJoinAndSelect('r.payments', 'payments')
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
   * Consulter un contrat de location par son identifiant.
   */
  async findOne(id: number): Promise<Rental> {
    const rental = await this.rentalRepo.findOne({
      where: { id },
      relations: { client: true, vehicle: true, payments: true },
    });
    if (!rental) {
      throw new NotFoundException(`Contrat de location #${id} introuvable.`);
    }
    return rental;
  }

  /**
   * Mettre à jour un contrat ou enregistrer le retour du véhicule.
   */
  async update(id: number, dto: UpdateRentalDto): Promise<Rental> {
    const rental = await this.findOne(id);

    if (dto.actualEndDate) {
      const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Port-au-Prince',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      if (dto.actualEndDate > today) {
        throw new BadRequestException('La date de retour ne peut pas être dans le futur.');
      }
      if (dto.actualEndDate < rental.startDate) {
        throw new BadRequestException('La date de retour ne peut pas précéder la date de départ.');
      }
    }

    // Enregistrement du retour de véhicule (clôture)
    if (dto.status === RentalStatus.TERMINEE || dto.endMileage !== undefined) {
      const vehicle = await this.vehicleRepo.findOne({ where: { id: rental.vehicleId } });
      if (vehicle) {
        // Met à jour le kilométrage et rend le véhicule à nouveau disponible
        if (dto.endMileage !== undefined && dto.endMileage >= rental.startMileage) {
          vehicle.mileage = dto.endMileage;
        }
        vehicle.status = VehicleStatus.DISPONIBLE;
        await this.vehicleRepo.save(vehicle);
      }
    }

    Object.assign(rental, dto);
    return this.rentalRepo.save(rental);
  }
}
