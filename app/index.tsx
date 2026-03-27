import { Redirect } from 'expo-router';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import { isSupabaseConfigured } from '../supabase/client';

export default function Index() {
    const { authStatus } = useAuthStore();

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>LoanTracker 2.0</Text>
                <Text style={styles.subtitle}>Setup Required</Text>
                <Text style={styles.message}>
                    Please configure your Supabase credentials in .env.local
                </Text>
                <View style={styles.codeBlock}>
                    <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_URL=your-url</Text>
                    <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_ANON_KEY=your-key</Text>
                </View>
            </View>
        );
    }

    // Show loading while checking auth
    if (authStatus === 'loading') {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading...</Text>
            </View>
        );
    }

    // Redirect based on auth state
    if (authStatus === 'authenticated') {
        return <Redirect href="/(tabs)/dashboard" />;
    }

    return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        backgroundColor: '#F9FAFB',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#6366F1',
        marginBottom: 24,
    },
    message: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 16,
    },
    codeBlock: {
        backgroundColor: '#1F2937',
        padding: 16,
        borderRadius: 8,
        marginTop: 8,
    },
    code: {
        fontFamily: 'monospace',
        fontSize: 12,
        color: '#10B981',
        marginVertical: 2,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 14,
        color: '#6B7280',
    },
});
