import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ExpensesService } from './expenses.service';
import { Expense } from './expense.entity';
import { BadRequestException } from '@nestjs/common';

describe('ExpensesService', () => {
  let service: ExpensesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExpensesService,
        { provide: getRepositoryToken(Expense), useValue: {} },
      ],
    }).compile();

    service = module.get<ExpensesService>(ExpensesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects an expense date later than today', async () => {
    await expect(
      service.create({
        amount: 10,
        category: 'Carburant',
        date: '2099-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
