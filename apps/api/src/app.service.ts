import type { InvestigationSummary } from '@caseflow/contracts';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'CaseFlow API is running';
  }

  getSampleInvestigation(): InvestigationSummary {
    return {
      id: 'CASE-101',
      title: 'Financial Investigation',
      description: 'Sample investigation for development',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assignedInvestigatorId: 'USER-101',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}
