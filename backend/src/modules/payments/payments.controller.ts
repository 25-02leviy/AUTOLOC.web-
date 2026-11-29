// =============================================================================
// src/modules/payments/payments.controller.ts
// =============================================================================
//
// RBAC STRICT CÔTÉ BACKEND :
// - Lecture (GET)   : ADMIN, MANAGER, EMPLOYE
// - Création (POST) : ADMIN, MANAGER, EMPLOYE ("Enregistrement des paiements")
// =============================================================================

import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwtAuth.guards';
import { RolesGuard } from '../users/roles.guard';
import { Roles } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

interface RequestWithUser extends Request {
  user: { id: number; email: string; role: UserRole };
}

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  create(@Body() dto: CreatePaymentDto, @Req() req: RequestWithUser) {
    return this.paymentsService.create(dto, req.user?.id);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findAll(@Query() query: PaymentQueryDto) {
    return this.paymentsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.paymentsService.findOne(id);
  }
}
