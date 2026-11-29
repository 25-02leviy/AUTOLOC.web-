import { Test, TestingModule } from '@nestjs/testing';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { ROLES_KEY } from '../users/roles.decorator';
import { UserRole } from '../users/user.entity';

describe('ExpensesController', () => {
  let controller: ExpensesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExpensesController],
      providers: [{ provide: ExpensesService, useValue: {} }],
    }).compile();

    controller = module.get<ExpensesController>(ExpensesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('allows administrators and managers to manage expenses', () => {
    expect(Reflect.getMetadata(ROLES_KEY, ExpensesController)).toEqual([
      UserRole.ADMIN,
      UserRole.MANAGER,
    ]);
  });

  it('restricts expense deletion to administrators', () => {
    const removeDescriptor = Object.getOwnPropertyDescriptor(
      ExpensesController.prototype,
      'remove',
    );
    const removeHandler: unknown = removeDescriptor?.value;
    if (typeof removeHandler !== 'function') {
      throw new Error('Expense delete route handler is missing.');
    }
    expect(Reflect.getMetadata(ROLES_KEY, removeHandler)).toEqual([
      UserRole.ADMIN,
    ]);
  });
});
