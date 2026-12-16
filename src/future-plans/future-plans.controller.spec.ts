import { Test, TestingModule } from '@nestjs/testing';
import { FuturePlansController } from './future-plans.controller';

describe('FuturePlansController', () => {
  let controller: FuturePlansController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FuturePlansController],
    }).compile();

    controller = module.get<FuturePlansController>(FuturePlansController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
