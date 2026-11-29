 import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from '../clients/client.entity';
import { Expense } from '../expenses/expense.entity';
import { Payment } from '../payments/payment.entity';
import { Rental, RentalStatus } from '../rentals/rental.entity';
import { Vehicle } from '../vehicles/vehicle.entity';
import { ReportQueryDto } from './dto/report-query.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Rental)
    private readonly rentals: Repository<Rental>,
    @InjectRepository(Vehicle)
    private readonly vehicles: Repository<Vehicle>,
    @InjectRepository(Client)
    private readonly clients: Repository<Client>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    @InjectRepository(Expense)
    private readonly expenses: Repository<Expense>,
  ) {}

  async getReports({ from, to }: ReportQueryDto) {
    if (from && to && from > to) {
      throw new BadRequestException(
        'La date de début doit précéder ou égaler la date de fin.',
      );
    }

    const rentalQuery = this.rentals
      .createQueryBuilder('rental')
      .orderBy('rental.startDate', 'DESC');
    const paymentQuery = this.payments.createQueryBuilder('payment');
    const expenseQuery = this.expenses.createQueryBuilder('expense');

    if (from) {
      rentalQuery.andWhere('rental.startDate >= :from', { from });
      paymentQuery.andWhere('payment.date >= :from', { from });
      expenseQuery.andWhere('expense.date >= :from', { from });
    }
    if (to) {
      rentalQuery.andWhere('rental.startDate <= :to', { to });
      paymentQuery.andWhere('payment.date <= :to', { to });
      expenseQuery.andWhere('expense.date <= :to', { to: `${to} 23:59:59` });
    }

    const [vehicles, clients, rentals, payments, expenses] = await Promise.all([
      this.vehicles.find({ relations: { category: true } }),
      this.clients.find(),
      rentalQuery.getMany(),
      paymentQuery.getMany(),
      expenseQuery.getMany(),
    ]);

    const paymentsByRental = new Map<number, number>();
    for (const payment of payments) {
      paymentsByRental.set(
        payment.rentalId,
        (paymentsByRental.get(payment.rentalId) || 0) +
          Number(payment.amount || 0),
      );
    }

    const topVehicles = vehicles
      .map((vehicle) => {
        const vehicleRentals = rentals.filter(
          (rental) => rental.vehicleId === vehicle.id,
        );
        return {
          id: vehicle.id,
          name: `${vehicle.brand} ${vehicle.model}`,
          plate: vehicle.plateNumber,
          category: vehicle.category?.name || 'Standard',
          rentalCount: vehicleRentals.length,
          revenue: vehicleRentals.reduce(
            (sum, rental) => sum + (paymentsByRental.get(rental.id) || 0),
            0,
          ),
        };
      })
      .sort((a, b) => b.rentalCount - a.rentalCount);

    const topClients = clients
      .map((client) => {
        const clientRentals = rentals.filter(
          (rental) => rental.clientId === client.id,
        );
        return {
          id: client.id,
          name: client.name,
          phone: client.phone,
          rentalsCount: clientRentals.length,
          totalSpent: clientRentals.reduce(
            (sum, rental) => sum + (paymentsByRental.get(rental.id) || 0),
            0,
          ),
        };
      })
      .sort((a, b) => b.rentalsCount - a.rentalsCount);

    const monthly = new Map<
      string,
      { month: string; ca: number; depenses: number }
    >();
    const addToMonth = (
      value: string | Date,
      key: 'ca' | 'depenses',
      amount: number,
    ) => {
      const date =
        value instanceof Date
          ? value.toISOString().slice(0, 10)
          : String(value);
      const monthKey = date.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
      const entry = monthly.get(monthKey) || {
        month: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(
          new Date(`${monthKey}-01T00:00:00`),
        ),
        ca: 0,
        depenses: 0,
      };
      entry[key] += amount;
      monthly.set(monthKey, entry);
    };

    payments.forEach((payment) =>
      addToMonth(payment.date, 'ca', Number(payment.amount || 0)),
    );
    expenses.forEach((expense) =>
      addToMonth(expense.date, 'depenses', Number(expense.amount || 0)),
    );

    const totalRevenue = payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0,
    );
    const totalExpenses = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount || 0),
      0,
    );

    return {
      metrics: {
        totalRevenue,
        totalExpenses,
        estimatedProfit: totalRevenue - totalExpenses,
        totalVehicles: vehicles.length,
      },
      charts: {
        monthlyRevenue: [...monthly.entries()]
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([, item]) => item),
      },
      topVehicles,
      topClients,
      activeRentalsCount: rentals.filter(
        (rental) => rental.status === RentalStatus.EN_COURS,
      ).length,
      completedRentalsCount: rentals.filter(
        (rental) => rental.status === RentalStatus.TERMINEE,
      ).length,
    };
  }
}
