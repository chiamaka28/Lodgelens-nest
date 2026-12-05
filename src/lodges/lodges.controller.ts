import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { LodgeService } from '../lodges/services/lodge.service';

@Controller('lodges')
export class LodgesController {
  constructor(private readonly lodgesService: LodgeService) {}

  @Public()
  @Get()
  getLodges(@Query('query') query?: string) {
    return this.lodgesService.getLodges(query);
  }
}
