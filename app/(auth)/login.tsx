import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, Image } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
    const { signInWithGoogle, signInWithEmail } = useAuthStore();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [showEmailInput, setShowEmailInput] = useState(false);

    const handleGoogleSignIn = async () => {
        try {
            setLoading(true);
            await signInWithGoogle();
            // Navigation will be handled by auth state change
        } catch (error) {
            Alert.alert(
                'Sign In Failed',
                error instanceof Error ? error.message : 'Failed to sign in with Google'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleMagicLink = async () => {
        if (!email.trim()) {
            Alert.alert('Email Required', 'Please enter your email address');
            return;
        }

        try {
            setLoading(true);
            await signInWithEmail(email);
            Alert.alert(
                'Check Your Email',
                'We sent you a magic link. Click the link in your email to sign in.',
                [{ text: 'OK' }]
            );
            setEmail('');
            setShowEmailInput(false);
        } catch (error) {
            Alert.alert(
                'Failed to Send Link',
                error instanceof Error ? error.message : 'Failed to send magic link'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {/* Logo */}
                <View style={styles.logoContainer}>
                    <Image
                        source={require('@/assets/logo.jpg')}
                        style={styles.logoImage}
                        resizeMode="contain"
                    />
                    <Text style={styles.tagline}>Track loans with clarity</Text>
                </View>

                {/* Auth buttons */}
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

                    <View style={styles.divider}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>or</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    {showEmailInput ? (
                        <>
                            <TextInput
                                style={styles.emailInput}
                                placeholder="Enter your email"
                                placeholderTextColor="#9CA3AF"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                editable={!loading}
                            />
                            <Button
                                mode="contained"
                                onPress={handleMagicLink}
                                style={styles.magicLinkButton}
                                contentStyle={styles.buttonContent}
                                labelStyle={styles.buttonLabel}
                                loading={loading}
                                disabled={loading}
                            >
                                Send Magic Link
                            </Button>
                            <Button
                                mode="text"
                                onPress={() => {
                                    setShowEmailInput(false);
                                    setEmail('');
                                }}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                        </>
                    ) : (
                        <Button
                            mode="outlined"
                            onPress={() => setShowEmailInput(true)}
                            style={styles.emailToggleButton}
                            contentStyle={styles.buttonContent}
                            labelStyle={styles.emailToggleLabel}
                            disabled={loading}
                        >
                            Sign in with Email
                        </Button>
                    )}
                </View>

                {/* Footer */}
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
        marginBottom: 16,
        backgroundColor: '#6366F1',
    },
    buttonContent: {
        height: 52,
    },
    buttonLabel: {
        fontSize: 16,
        fontWeight: '600',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 16,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E5E7EB',
    },
    dividerText: {
        marginHorizontal: 16,
        color: '#9CA3AF',
        fontSize: 14,
    },
    emailInput: {
        height: 52,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 16,
        marginBottom: 12,
        backgroundColor: '#FFFFFF',
    },
    magicLinkButton: {
        marginBottom: 8,
        backgroundColor: '#6366F1',
    },
    emailToggleButton: {
        borderColor: '#D1D5DB',
    },
    emailToggleLabel: {
        color: '#374151',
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
