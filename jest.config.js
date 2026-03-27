/** @type {import('jest').Config} */
module.exports = {
    roots: ['<rootDir>'],
    testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
    moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/$1',
    },
    transform: {
        '^.+\\.(ts|tsx)$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
    },
    transformIgnorePatterns: [
        'node_modules/(?!(date-fns)/)',
    ],
    collectCoverageFrom: [
        'utils/**/*.{ts,tsx}',
        'stores/**/*.{ts,tsx}',
        '!**/*.d.ts',
        '!**/node_modules/**',
    ],
    coverageThreshold: {
        global: {
            branches: 50,
            functions: 50,
            lines: 50,
            statements: 50,
        },
    },
    testEnvironment: 'node',
};
