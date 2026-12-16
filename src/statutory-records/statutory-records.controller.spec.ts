import { Test, TestingModule } from '@nestjs/testing';
import { StatutoryRecordsController } from './statutory-records.controller';

describe('StatutoryRecordsController', () => {
  let controller: StatutoryRecordsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StatutoryRecordsController],
    }).compile();

    controller = module.get<StatutoryRecordsController>(StatutoryRecordsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
