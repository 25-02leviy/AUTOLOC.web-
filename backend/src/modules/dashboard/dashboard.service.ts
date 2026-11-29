import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Repository } from 'typeorm';
import { Category } from '../categories/category.entity';
import { Client } from '../clients/client.entity';
import { Vehicle, VehicleStatus } from '../vehicles/vehicle.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async summary() {
    const [
      countUsers,
      countClients,
      countVehicles,
      availableVehicles,
      countCategories,
    ] = await Promise.all([
      this.userRepository.count(),
      this.clientRepository.count(),
      this.vehicleRepository.count(),
      this.vehicleRepository.count({
        where: { status: VehicleStatus.DISPONIBLE },
      }),
      this.categoryRepository.count(),
    ]);

    return {
      countUsers,
      countClients,
      countVehicles,
      availableVehicles,
      countCategories,
    };
  }
}
