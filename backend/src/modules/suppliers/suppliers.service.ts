import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './supplier.entity';
import { SupplierDto } from './dto/supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
  ) {}

  create(input: SupplierDto): Promise<Supplier> {
    return this.suppliersRepository.save(
      this.suppliersRepository.create(input),
    );
  }

  findAll(): Promise<Supplier[]> {
    return this.suppliersRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Supplier> {
    const supplier = await this.suppliersRepository.findOne({ where: { id } });
    if (!supplier) {
      throw new NotFoundException(`Fournisseur ${id} introuvable`);
    }
    return supplier;
  }

  async update(id: number, input: SupplierDto): Promise<Supplier> {
    const supplier = await this.findOne(id);
    Object.assign(supplier, input);
    return this.suppliersRepository.save(supplier);
  }

  async remove(id: number): Promise<void> {
    const supplier = await this.findOne(id);
    await this.suppliersRepository.remove(supplier);
  }
}
