import { ConfigService } from '@nestjs/config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../../users/user.entity';

@Injectable()
export class JwtStrategies extends PassportStrategy(Strategy) {
    constructor(
        configService: ConfigService,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
    ){
        super(
            {
                jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
                ignoreExpiration: false,
                secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
            },

        );
    }
    async validate(payload: { sub: number; tokenVersion?: number })
    {
        // Lire l'état courant en base permet de bloquer immédiatement un compte
        // désactivé et de comparer la version de session au JWT reçu.
        const user = await this.usersRepository.findOne({
            where: { id: payload.sub },
            select: {
                id: true,
                email: true,
                role: true,
                isActive: true,
                tokenVersion: true,
            },
        });
        if (!user || user.isActive === '0') {
            throw new UnauthorizedException('Utilisateur invalide ou désactivé');
        }

        // Les anciens JWT n'avaient pas cette propriété; ils sont traités comme
        // version 0 et seront rejetés dès la prochaine connexion (version 1).
        if ((payload.tokenVersion ?? 0) !== user.tokenVersion) {
            throw new UnauthorizedException(
                'Session expirée. Veuillez vous reconnecter.',
            );
        }

        return{
            id: user.id,
            email: user.email,
            role: user.role as UserRole,
        }
    }
}