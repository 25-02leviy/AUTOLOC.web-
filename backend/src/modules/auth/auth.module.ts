import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { config } from 'process';
import { ConfigService } from '@nestjs/config';
import { JwtStrategies } from './strategies/jwt.strategy';
import { RolesGuard } from '../users/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService)=> ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
//tan ekspirasyon
        signOptions : {
          expiresIn: "9h",
          //nbr d'heure de bureau
        }
      })
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategies, RolesGuard],
})

export class AuthModule {}
