import { IsEmail, Length, IsString, IsNotEmpty } from 'class-validator';

export class registerDto {
  @IsNotEmpty()
  @Length(4, 30)
  @IsString()
  fullname!: string;

  @IsNotEmpty()
  @Length(3, 15)
  @IsString()
  username!: string;

  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @Length(8, 30)
  @IsString()
  password!: string;
}
