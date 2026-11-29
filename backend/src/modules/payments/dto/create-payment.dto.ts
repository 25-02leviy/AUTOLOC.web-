// =============================================================================
// src/modules/payments/dto/create-payment.dto.ts
// =============================================================================

import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsDateString,
  IsIn,
  IsString,
  ValidateIf,
  Matches,
} from 'class-validator';
import { PaymentMethod } from '../payment.entity';

export class CreatePaymentDto {
  @IsNotEmpty({ message: 'Le contrat de location concerné est obligatoire.' })
  @IsNumber()
  rentalId!: number;

  @IsNotEmpty({ message: 'Le montant du règlement est obligatoire.' })
  @IsNumber()
  @IsPositive({ message: 'Le montant doit être supérieur à zéro.' })
  amount!: number;

  @IsNotEmpty({ message: 'Le mode de règlement est obligatoire.' })
  @IsIn([
    PaymentMethod.ESPECES,
    PaymentMethod.CARTE_BANCAIRE,
    PaymentMethod.VIREMENT,
    PaymentMethod.AUTRE,
  ])
  paymentMethod!: PaymentMethod;

  @ValidateIf(
    (payment: CreatePaymentDto) =>
      payment.paymentMethod !== PaymentMethod.ESPECES,
  )
  @IsString()
  @Matches(/\S/, {
    message:
      'La référence de transaction est obligatoire hors paiement en espèces.',
  })
  reference?: string;

  @IsNotEmpty({ message: 'La date du paiement est obligatoire.' })
  @IsDateString()
  date!: string;
}
