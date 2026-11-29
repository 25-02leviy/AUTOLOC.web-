import { Length, IsString, IsNotEmpty } from 'class-validator';

export class loginDto {
  @IsNotEmpty()
  @IsString()
  @Length(3, 254)
  email!: string;

  @IsNotEmpty()
  @Length(8, 30)
  @IsString()
  password!: string;
}
