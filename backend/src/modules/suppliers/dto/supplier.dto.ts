import { IsString, MinLength } from 'class-validator';

export class SupplierDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  contact!: string;
}
