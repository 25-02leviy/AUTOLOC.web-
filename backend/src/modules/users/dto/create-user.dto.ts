import { IsEmail, IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { UserRole } from '../user.entity';

export class CreateUserDto {
  @IsString()
  @Length(4, 30)
  fullname!: string;

  @IsString()
  @Length(3, 15)
  username!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @Length(8, 30)
  password!: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
