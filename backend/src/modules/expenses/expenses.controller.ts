// =============================================================================
// src/modules/expenses/expenses.controller.ts
// =============================================================================
//
// RBAC STRICT CÔTÉ BACKEND :
// Consultation, ajout et modification réservés aux administrateurs et gestionnaires.
// La suppression reste réservée aux administrateurs.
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
  UseGuards,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseQueryDto } from './dto/expense-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  create(@Body() input: CreateExpenseDto) {
    return this.expensesService.create(input);
  }

  @Get()
  findAll(@Query() filters: ExpenseQueryDto) {
    return this.expensesService.findAll(filters);
  }

  @Get('statistics')
  statistics(@Query() filters: ExpenseQueryDto) {
    return this.expensesService.statistics(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.expensesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateExpenseDto,
  ) {
    return this.expensesService.update(id, input);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.expensesService.remove(id);
  }
}
