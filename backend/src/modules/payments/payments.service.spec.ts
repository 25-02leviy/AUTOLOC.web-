import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Payment, PaymentMethod } from './payment.entity';
import { PaymentsService } from './payments.service';
import { Rental } from '../rentals/rental.entity';

describe('PaymentsService', () => {
  let service: PaymentsService;
  const paymentRepository = {
    create: jest.fn((input: Partial<Payment>) => input),
    save: jest.fn((input: Partial<Payment>) => Promise.resolve(input)),
  };
  const rentalRepository = {
    findOne: jest.fn(() =>
      Promise.resolve({
        id: 1,
        totalAmount: 100,
        paidAmount: 0,
      }),
    ),
    save: jest.fn((input: Record<string, unknown>) => Promise.resolve(input)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getRepositoryToken(Payment), useValue: paymentRepository },
        { provide: getRepositoryToken(Rental), useValue: rentalRepository },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('requires a transaction reference for non-cash payments', async () => {
    await expect(
      service.create({
        rentalId: 1,
        amount: 25,
        paymentMethod: PaymentMethod.CARTE_BANCAIRE,
        date: '2026-01-01',
      }),
    ).rejects.toThrow('La référence de transaction est obligatoire');
    expect(rentalRepository.findOne).not.toHaveBeenCalled();
  });

  it('allows cash payments without a reference', async () => {
    const payment = await service.create({
      rentalId: 1,
      amount: 25,
      paymentMethod: PaymentMethod.ESPECES,
      date: '2026-01-01',
    });

    expect(payment.reference).toBeNull();
    expect(paymentRepository.save).toHaveBeenCalled();
  });
});
