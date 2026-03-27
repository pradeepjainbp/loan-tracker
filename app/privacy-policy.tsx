import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SIZES } from '@/constants/sizes';

export default function PrivacyPolicyScreen() {
    const router = useRouter();

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <IconButton
                    icon="arrow-left"
                    size={24}
                    onPress={() => router.back()}
                />
                <Text style={styles.headerTitle}>Privacy Policy</Text>
                <View style={{ width: 48 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
                <Text style={styles.lastUpdated}>Last Updated: December 31, 2024</Text>

                <Text style={styles.sectionTitle}>1. Introduction</Text>
                <Text style={styles.paragraph}>
                    LoanTracker ("we," "our," or "us") is a free, personal loan tracking application.
                    This Privacy Policy explains how we collect, use, and protect your information
                    when you use our application. By using LoanTracker, you agree to this Privacy Policy.
                </Text>

                <Text style={styles.sectionTitle}>2. Information We Collect</Text>
                <Text style={styles.paragraph}>
                    <Text style={styles.bold}>Account Information:</Text> When you sign in, we collect
                    your email address and display name from your authentication provider (Google or email).
                </Text>
                <Text style={styles.paragraph}>
                    <Text style={styles.bold}>Loan Data:</Text> You voluntarily enter loan information
                    including amounts, dates, interest rates, counterparty names, and payment records.
                    This data is stored securely and associated with your account.
                </Text>
                <Text style={styles.paragraph}>
                    <Text style={styles.bold}>Usage Data:</Text> We may collect basic usage analytics
                    to improve the app experience.
                </Text>

                <Text style={styles.sectionTitle}>3. How We Use Your Information</Text>
                <Text style={styles.paragraph}>
                    • To provide and maintain the LoanTracker service{'\n'}
                    • To allow you to track loans and payments{'\n'}
                    • To enable collaboration features (sharing loans with others){'\n'}
                    • To improve the application{'\n'}
                    • We do NOT sell, rent, or share your personal data with third parties for marketing purposes
                </Text>

                <Text style={styles.sectionTitle}>4. Data Storage & Security</Text>
                <Text style={styles.paragraph}>
                    Your data is stored securely using Supabase (built on PostgreSQL) with
                    Row Level Security (RLS) policies ensuring you can only access your own data.
                    All data transmission is encrypted using HTTPS/TLS.
                </Text>

                <Text style={styles.sectionTitle}>5. Your Rights</Text>
                <Text style={styles.paragraph}>
                    You have the right to:{'\n'}
                    • Access your data via the Export feature{'\n'}
                    • Delete your account and all associated data{'\n'}
                    • Update your profile information{'\n'}
                    • Revoke access to shared loans
                </Text>

                <Text style={styles.sectionTitle}>6. Data Retention</Text>
                <Text style={styles.paragraph}>
                    We retain your data for as long as your account is active. If you delete
                    your account, all your personal data will be permanently removed from our servers.
                </Text>

                <Text style={styles.sectionTitle}>7. Free Service</Text>
                <Text style={styles.paragraph}>
                    LoanTracker is and will always remain <Text style={styles.bold}>completely free</Text>.
                    We do not charge any fees, display advertisements, or monetize your data in any way.
                    This app is provided as a personal utility tool.
                </Text>

                <Text style={styles.sectionTitle}>8. Disclaimer of Warranties</Text>
                <Text style={styles.paragraph}>
                    This application is provided "AS IS" without warranty of any kind. We make no
                    guarantees about the accuracy of calculations, reliability of the service, or
                    suitability for any particular purpose. LoanTracker is NOT legal or financial advice
                    and should NOT be used as legal proof of any loan agreement.
                </Text>

                <Text style={styles.sectionTitle}>9. Contact</Text>
                <Text style={styles.paragraph}>
                    For any privacy-related questions, please contact us through the app's support channels.
                </Text>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        ⚠️ LoanTracker is a personal record-keeping tool. All loan data entered is
                        your responsibility. This app provides no legal protection or enforceability
                        for any financial agreements.
                    </Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SIZES.SPACING_SM,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    headerTitle: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: SIZES.SPACING_LG,
    },
    lastUpdated: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        fontStyle: 'italic',
        marginBottom: SIZES.SPACING_LG,
    },
    sectionTitle: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '700',
        color: '#111827',
        marginTop: SIZES.SPACING_LG,
        marginBottom: SIZES.SPACING_SM,
    },
    paragraph: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#374151',
        lineHeight: 22,
        marginBottom: SIZES.SPACING_MD,
    },
    bold: {
        fontWeight: '600',
    },
    footer: {
        marginTop: SIZES.SPACING_XL,
        padding: SIZES.SPACING_MD,
        backgroundColor: '#FEF3C7',
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#F59E0B',
    },
    footerText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#92400E',
        lineHeight: 20,
    },
});
