import type { InvestigationSummary } from '@caseflow/contracts';
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('cases/sample')
  getSampleInvestigation(): InvestigationSummary {
    return this.appService.getSampleInvestigation();
  }
}
