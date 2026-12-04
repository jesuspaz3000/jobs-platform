import Box from '@mui/material/Box';
import type { WorkerSummary } from '@jobs/contracts';
import WorkerCard, { type Wanted } from './WorkerCard';

export default function WorkerGrid({ workers, wanted }: { workers: WorkerSummary[]; wanted: Wanted }) {
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
      {workers.map((worker) => (
        <WorkerCard key={worker.id} worker={worker} wanted={wanted} />
      ))}
    </Box>
  );
}
