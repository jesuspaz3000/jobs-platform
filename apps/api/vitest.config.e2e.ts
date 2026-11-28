import { defineConfig } from 'vitest/config';

// Tests e2e: requieren PostgreSQL en marcha (npm run db:up) con las migraciones aplicadas.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
