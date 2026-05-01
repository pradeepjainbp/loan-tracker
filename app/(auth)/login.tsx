import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, Alert } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
    const { signInWithGoogle, authStatus } = useAuthStore();
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    // Redirect to dashboard if already authenticated (handles OAuth callback)
    useEffect(() => {
        if (authStatus === 'authenticated') {
            router.replace('/(tabs)/dashboard');
        }
    }, [authStatus]);

    const handleGoogleSignIn = async () => {
        try {
            setLoading(true);
            await signInWithGoogle();
        } catch (error) {
            Alert.alert(
                'Sign In Failed',
                error instanceof Error ? error.message : 'Failed to sign in with Google'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.logoContainer}>
                    <Image
                        source={require('@/assets/logo.jpg')}
                        style={styles.logoImage}
                        resizeMode="contain"
                    />
                    <Text style={styles.tagline}>Track loans with clarity</Text>
                </View>

                <View style={styles.authSection}>
                    <Button
                        mode="contained"
                        onPress={handleGoogleSignIn}
                        style={styles.googleButton}
                        contentStyle={styles.buttonContent}
                        labelStyle={styles.buttonLabel}
                        loading={loading}
                        disabled={loading}
                    >
                        Continue with Google
                    </Button>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        By continuing, you agree to our{' '}
                        <Text style={styles.link}>Terms</Text> and{' '}
                        <Text style={styles.link}>Privacy Policy</Text>
                    </Text>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 48,
    },
    logoImage: {
        width: 120,
        height: 120,
        marginBottom: 16,
    },
    tagline: {
        fontSize: 18,
        color: '#6B7280',
    },
    authSection: {
        marginBottom: 32,
    },
    googleButton: {
        backgroundColor: '#6366F1',
    },
    buttonContent: {
        height: 52,
    },
    buttonLabel: {
        fontSize: 16,
        fontWeight: '600',
    },
    footer: {
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
        lineHeight: 18,
    },
    link: {
        color: '#6366F1',
        textDecorationLine: 'underline',
    },
});
