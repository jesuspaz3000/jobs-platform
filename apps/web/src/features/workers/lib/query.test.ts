import { describe, expect, it } from 'vitest';
import { workerListQuerySchema } from '@jobs/contracts';
import { workersHref } from './query';

describe('workersHref', () => {
  it('sin filtros queda limpia', () => {
    expect(workersHref({ sort: 'complete' })).toBe('/workers');
  });

  it('lo que arma se lee igual al volver', () => {
    const filters = { q: 'mayólica & piso', group: 'OBRA', trade: 'albanil', years: 6, tools: true, ad: true, sort: 'recent' } as const;
    const params = Object.fromEntries(new URL(workersHref(filters, 2), 'http://x').searchParams);
    expect(workerListQuerySchema.parse(params)).toMatchObject({ ...filters, page: 2 });
  });
});
