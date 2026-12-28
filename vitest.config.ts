import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 20000, coverage: { include: ['src/rules/**'], thresholds: { branches: 85 } } },
});
