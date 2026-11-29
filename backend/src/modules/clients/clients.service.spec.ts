// import { Test, TestingModule } from '@nestjs/testing';
// import { getRepositoryToken } from '@nestjs/typeorm';
// import { ConflictException } from '@nestjs/common';
// import { QueryFailedError } from 'typeorm';
// import { ClientsService } from './clients.service';
// import { Client } from './client.entity';
// import { CreateClientDto } from './dto/create-client.dto';

// describe('ClientsService', () => {
//   let service: ClientsService;
//   let repository: {
//     findOne: jest.Mock;
//     create: jest.Mock;
//     save: jest.Mock;
//   };

//   const input: CreateClientDto = {
//     name: 'Romeus Eliezer',
//     Adresse: '123 rue Exemple',
//     NIF: 123457,
//     NoPermis: 789015,
//     email: 'romeus3@gmail.com',
//     phone: '555-0100',
//     history: 'Client depuis 2026',
//   };

//   beforeEach(async () => {
//     repository = {
//       findOne: jest.fn().mockResolvedValue(null),
//       create: jest.fn((value) => value),
//       save: jest.fn(),
//     };

//     const module: TestingModule = await Test.createTestingModule({
//       providers: [
//         ClientsService,
//         { provide: getRepositoryToken(Client), useValue: repository },
//       ],
//     }).compile();

//     service = module.get<ClientsService>(ClientsService);
//   });

//   it('should be defined', () => {
//     expect(service).toBeDefined();
//   });

//   it('returns a conflict when the NIF is already registered', async () => {
//     repository.findOne.mockResolvedValueOnce(
//       Object.assign(new Client(), { NIF: input.NIF }),
//     );

//     await expect(service.create(input)).rejects.toThrow(
//       new ConflictException('Un client avec ce NIF existe déjà.'),
//     );
//     expect(repository.save).not.toHaveBeenCalled();
//   });

//   it('maps a concurrent duplicate-key error to a conflict', async () => {
//     const driverError = Object.assign(new Error('Duplicate entry'), {
//       code: 'ER_DUP_ENTRY',
//     });
//     repository.save.mockRejectedValue(
//       new QueryFailedError('INSERT INTO client', [], driverError),
//     );

//     await expect(service.create(input)).rejects.toThrow(
//       'Cette adresse email, ce NIF ou ce numéro de permis est déjà utilisé.',
//     );
//   });
// });
