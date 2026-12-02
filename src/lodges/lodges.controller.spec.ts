import { Test, TestingModule } from '@nestjs/testing';
import { LodgesController } from './lodges.controller';

describe('LodgesController', () => {
  let controller: LodgesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LodgesController],
    }).compile();

    controller = module.get<LodgesController>(LodgesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
