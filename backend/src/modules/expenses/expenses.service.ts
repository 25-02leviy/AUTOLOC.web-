import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { SelectQueryBuilder } from 'typeorm';
import { Expense } from './expense.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseQueryDto } from './dto/expense-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
  ) {}

  create(input: CreateExpenseDto): Promise<Expense> {
    this.assertDateIsNotInFuture(input.date);
    return this.expensesRepository.save(
      this.expensesRepository.create({
        amount: input.amount,
        category: input.category,
        ...(input.date ? { date: new Date(input.date) } : {}),
      }),
    );
  }

  findAll(filters: ExpenseQueryDto): Promise<Expense[]> {
    const query = this.expensesRepository.createQueryBuilder('expense');
    this.applyFilters(query, filters);
    return query.orderBy('expense.date', 'DESC').getMany();
  }

  async findOne(id: number): Promise<Expense> {
    const expense = await this.expensesRepository.findOne({ where: { id } });
    if (!expense) {
      throw new NotFoundException(`Depense ${id} introuvable`);
    }
    return expense;
  }

  async update(id: number, input: UpdateExpenseDto): Promise<Expense> {
    const expense = await this.findOne(id);
    this.assertDateIsNotInFuture(input.date);
    if (input.amount !== undefined) expense.amount = input.amount;
    if (input.category !== undefined) expense.category = input.category;
    if (input.date) expense.date = new Date(input.date);
    return this.expensesRepository.save(expense);
  }

  async remove(id: number): Promise<void> {
    const expense = await this.findOne(id);
    await this.expensesRepository.remove(expense);
  }

  async statistics(filters: ExpenseQueryDto) {
    const query = this.expensesRepository
      .createQueryBuilder('expense')
      .select('COALESCE(SUM(expense.amount), 0)', 'totalAmount')
      .addSelect('COUNT(expense.id)', 'count');
    this.applyFilters(query, filters);

    const summary = await query.getRawOne<{
      totalAmount: string | number;
      count: string | number;
    }>();
    const categoryQuery = this.expensesRepository
      .createQueryBuilder('expense')
      .select('expense.category', 'category')
      .addSelect('SUM(expense.amount)', 'totalAmount')
      .addSelect('COUNT(expense.id)', 'count')
      .groupBy('expense.category');
    this.applyFilters(categoryQuery, filters);
    const categories = await categoryQuery
      .orderBy('SUM(expense.amount)', 'DESC')
      .getRawMany<{
        category: string;
        totalAmount: string | number;
        count: string | number;
      }>();

    return {
      totalAmount: Number(summary?.totalAmount ?? 0),
      count: Number(summary?.count ?? 0),
      byCategory: categories.map((item) => ({
        category: item.category,
        totalAmount: Number(item.totalAmount),
        count: Number(item.count),
      })),
    };
  }

  private applyFilters(
    query: SelectQueryBuilder<Expense>,
    filters: ExpenseQueryDto,
  ): void {
    if (filters.category) {
      query.andWhere('LOWER(expense.category) LIKE LOWER(:category)', {
        category: `%${filters.category}%`,
      });
    }
    if (filters.from) {
      query.andWhere('expense.date >= :from', { from: filters.from });
    }
    if (filters.to) {
      const endDate = /^\d{4}-\d{2}-\d{2}$/.test(filters.to)
        ? `${filters.to} 23:59:59`
        : filters.to;
      query.andWhere('expense.date <= :to', { to: endDate });
    }
  }

  private assertDateIsNotInFuture(date?: string): void {
    if (date && date.slice(0, 10) > new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException(
        'La date d’une dépense ne peut pas dépasser la date du jour.',
      );
    }
  }
}
