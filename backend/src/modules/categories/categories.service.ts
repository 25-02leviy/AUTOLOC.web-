import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Category } from './category.entity';
import { CategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
  ) {}

  async create(input: CategoryDto): Promise<Category> {
        if (await this.categoriesRepository.findOne({ where: { name: input.name } })) {
          throw new ConflictException('Une categorie avec ce Nom existe deja.');
        }
    
        
        try {
          return await this.categoriesRepository.save(
            this.categoriesRepository.create(input),
          );
        } catch (error) {
          if (
            error instanceof QueryFailedError &&
            error.driverError?.code === 'ER_DUP_ENTRY'
          ) {
            throw new ConflictException(
              'ce Nom existe deja.',
            );
          }
    
          throw error;
        }
      }
  findAll(): Promise<Category[]> {
    return this.categoriesRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoriesRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Categorie ${id} introuvable`);
    }
    return category;
  }

  async update(id: number, input: CategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    category.name = input.name;
    return this.categoriesRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    await this.categoriesRepository.remove(category);
  }
}
