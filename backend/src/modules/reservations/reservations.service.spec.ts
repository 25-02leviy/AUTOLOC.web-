import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Client } from '../clients/client.entity';
import { Vehicle } from '../vehicles/vehicle.entity';
import { Reservation, ReservationStatus } from './reservation.entity';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  let service: ReservationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: getRepositoryToken(Reservation), useValue: {} },
        { provide: getRepositoryToken(Vehicle), useValue: {} },
        { provide: getRepositoryToken(Client), useValue: {} },
      ],
    }).compile();

    service = module.get<ReservationsService>(ReservationsService);
  });

  it('does not allow creation directly as converted', async () => {
    await expect(
      service.create({
        clientId: 1,
        vehicleId: 1,
        startDate: '2026-12-01',
        endDate: '2026-12-02',
        dailyRate: 50,
        status: ReservationStatus.CONVERTIE,
      }),
    ).rejects.toThrow('qu’en créant son contrat de location');
  });
});
