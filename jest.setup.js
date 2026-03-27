/**
 * Jest setup file
 */

// Mock expo modules
jest.mock('expo-constants', () => ({
    expoConfig: {
        extra: {
            supabaseUrl: 'https://test.supabase.co',
            supabaseAnonKey: 'test-key',
        },
    },
}));

jest.mock('@supabase/supabase-js', () => ({
    createClient: jest.fn(() => ({
        auth: {
            getUser: jest.fn(),
            getSession: jest.fn(),
            signInWithOAuth: jest.fn(),
            signInWithOtp: jest.fn(),
            signOut: jest.fn(),
            onAuthStateChange: jest.fn(() => ({
                data: { subscription: { unsubscribe: jest.fn() } },
            })),
        },
        from: jest.fn(() => ({
            select: jest.fn().mockReturnThis(),
            insert: jest.fn().mockReturnThis(),
            update: jest.fn().mockReturnThis(),
            delete: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            neq: jest.fn().mockReturnThis(),
            single: jest.fn().mockReturnThis(),
            maybeSingle: jest.fn().mockReturnThis(),
            order: jest.fn().mockReturnThis(),
        })),
    })),
}));

// Global test utilities
global.console = {
    ...console,
    // Suppress console.log in tests
    log: jest.fn(),
    // Keep errors and warnings visible
    error: console.error,
    warn: console.warn,
};
