import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    clearMocks: true,

    // Test file patterns
    include: ['src/**/*.spec.ts'],
    exclude: ['node_modules', 'dist', 'test/**/*'],

    coverage: {
      provider: 'v8',
      clean: false,
      reporter: [
        'text',
        'text-summary',
        'json-summary',
        'cobertura',
        'html',
        'lcov',
      ],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: [],
      thresholds: {
        branches: 95,
        functions: 95,
        lines: 95,
        statements: 95,
      },
    },
  },
});
