import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { describe, beforeEach, it } from 'node:test';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
function expect(service: AuthService) {
  return {
    toBeDefined() {
      if (service === undefined || service === null) {
        throw new Error('Expected service to be defined.');
      }
    },
  };
}

