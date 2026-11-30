import { describe, expect, it } from 'vitest';
import { fitWithin, MAX_SIDE } from './compress-image';

describe('fitWithin', () => {
  it('achica fotos grandes manteniendo la proporción', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: MAX_SIDE, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: MAX_SIDE });
  });

  it('no agranda fotos chicas', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
