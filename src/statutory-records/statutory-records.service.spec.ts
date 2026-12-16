import { Test, TestingModule } from '@nestjs/testing';
import { StatutoryRecordsService } from './statutory-records.service';

describe('StatutoryRecordsService', () => {
  let service: StatutoryRecordsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StatutoryRecordsService],
    }).compile();

    service = module.get<StatutoryRecordsService>(StatutoryRecordsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
