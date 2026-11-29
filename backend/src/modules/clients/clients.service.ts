import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Client } from './client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { ClientQueryDto } from './dto/client-query.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private readonly clientsRepository: Repository<Client>,
  ) {}

  async create(input: CreateClientDto): Promise<Client> {
    if (await this.clientsRepository.findOne({ where: { NIF: input.NIF } })) {
      throw new ConflictException('Un client avec ce NIF existe déjà.');
    }

    if (
      await this.clientsRepository.findOne({
        where: { NoPermis: input.NoPermis },
      })
    ) {
      throw new ConflictException(
        'Un client avec ce numéro de permis existe déjà.',
      );
    }

    if (
      await this.clientsRepository.findOne({ where: { email: input.email } })
    ) {
      throw new ConflictException(
        'Un client avec cette adresse email existe déjà.',
      );
    }

    try {
      return await this.clientsRepository.save(
        this.clientsRepository.create(input),
      );
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'Cette adresse email, ce NIF ou ce numéro de permis est déjà utilisé.',
        );
      }

      throw error;
    }
  }

  findAll(filters: ClientQueryDto): Promise<Client[]> {
    const query = this.clientsRepository.createQueryBuilder('client');

    // Chaque filtre est optionnel; les paramètres nommés évitent d'insérer
    // directement les valeurs reçues dans la requête SQL.
    if (filters.search) {
      query.andWhere(
        '(LOWER(client.name) LIKE LOWER(:search) OR LOWER(client.email) LIKE LOWER(:search) OR client.phone LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }
    if (filters.name) {
      query.andWhere('LOWER(client.name) LIKE LOWER(:name)', {
        name: `%${filters.name}%`,
      });
    }
    if (filters.email) {
      query.andWhere('LOWER(client.email) LIKE LOWER(:email)', {
        email: `%${filters.email}%`,
      });
    }
    if (filters.phone) {
      query.andWhere('client.phone LIKE :phone', {
        phone: `%${filters.phone}%`,
      });
    }

    return query.orderBy('client.name', 'ASC').getMany();
  }

  async findOne(id: number): Promise<Client> {
    const client = await this.clientsRepository.findOne({ where: { id } });
    if (!client) {
      throw new NotFoundException(`Client ${id} introuvable`);
    }
    return client;
  }

  async update(id: number, input: UpdateClientDto): Promise<Client> {
    const client = await this.findOne(id);
    Object.assign(client, input);
    return this.clientsRepository.save(client);
  }

  async remove(id: number): Promise<void> {
    const client = await this.findOne(id);
    await this.clientsRepository.remove(client);
  }
}
