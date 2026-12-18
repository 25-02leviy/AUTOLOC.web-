// =============================================================================
// src/modules/payments/payments.service.ts
// =============================================================================


import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment, PaymentMethod } from './payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { Rental } from '../rentals/rental.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Rental)
    private readonly rentalRepo: Repository<Rental>,
  ) {}

  /**
   * Enregistrer un paiement lié à un contrat de location.
   */
  async create(dto: CreatePaymentDto, userId?: number): Promise<Payment> {
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Port-au-Prince',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    if (dto.date > today) {
      throw new BadRequestException('La date du paiement ne peut pas être dans le futur.');
    }

    if (
      ![
        PaymentMethod.ESPECES,
        PaymentMethod.CARTE_BANCAIRE,
        PaymentMethod.VIREMENT,
        PaymentMethod.AUTRE,
      ].includes(dto.paymentMethod)
    ) {
      throw new BadRequestException(
        'Le mode de règlement sélectionné n’est pas pris en charge.',
      );
    }

    if (dto.paymentMethod !== PaymentMethod.ESPECES && !dto.reference?.trim()) {
      throw new BadRequestException(
        'La référence de transaction est obligatoire hors paiement en espèces.',
      );
    }

    const rental = await this.rentalRepo.findOne({ where: { id: dto.rentalId } });
    if (!rental) {
      throw new NotFoundException(`Contrat de location #${dto.rentalId} introuvable.`);
    }

    const currentPaid = Number(rental.paidAmount) || 0;
    const remaining = Number(rental.totalAmount) - currentPaid;

    // Règle de cohérence financière : un versement ne doit pas dépasser le solde restant
    if (dto.amount > remaining + 0.01) {
      throw new BadRequestException(
        `Le montant (${dto.amount} $) dépasse le solde restant dû (${remaining.toFixed(2)} $).`,
      );
    }

    const payment = this.paymentRepo.create({
      ...dto,
      reference: dto.reference?.trim() || null,
      receivedByUserId: userId ?? null,
    });

    const savedPayment = await this.paymentRepo.save(payment);

    // Mise à jour automatique du cumul réglé sur le contrat
    rental.paidAmount = Number((currentPaid + Number(dto.amount)).toFixed(2));
    await this.rentalRepo.save(rental);

    return savedPayment;
  }

  /**
   * Lister les règlements avec filtres et pagination.
   */
  async findAll(query: PaymentQueryDto) {
    const { rentalId, page = 1, limit = 20 } = query;
    const qb = this.paymentRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.rental', 'rental')
      .leftJoinAndSelect('rental.client', 'client')
      .orderBy('p.createdAt', 'DESC');

    if (rentalId) {
      qb.andWhere('p.rental_id = :rentalId', { rentalId });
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
   * Consulter un paiement par son ID.
   */
  async findOne(id: number): Promise<Payment> {
    const payment = await this.paymentRepo.findOne({
      where: { id },
      relations: { rental: { client: true } },
    });
    if (!payment) {
      throw new NotFoundException(`Paiement #${id} introuvable.`);
    }
    return payment;
  }
}
