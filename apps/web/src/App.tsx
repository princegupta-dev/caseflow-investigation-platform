import type { InvestigationSummary } from '@caseflow/contracts';

const sampleCase: InvestigationSummary = {
  id: 'CASE-101',
  title: 'Financial Investigation',
  description: 'Sample investigation for development',
  status: 'IN_PROGRESS',
  priority: 'HIGH',
  assignedInvestigatorId: 'USER-101',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function App() {
  return (
    <main>
      <h1>CaseFlow</h1>

      <h2>{sampleCase.title}</h2>

      <p>{sampleCase.description}</p>

      <p>Status: {sampleCase.status}</p>

      <p>Priority: {sampleCase.priority}</p>
    </main>
  );
}

export default App;
