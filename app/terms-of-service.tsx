import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SIZES } from '@/constants/sizes';

export default function TermsOfServiceScreen() {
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
                <Text style={styles.headerTitle}>Terms of Service</Text>
                <View style={{ width: 48 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
                <Text style={styles.lastUpdated}>Last Updated: December 31, 2024</Text>

                <Text style={styles.importantBox}>
                    ⚠️ IMPORTANT: Please read these terms carefully. By using LoanTracker,
                    you acknowledge that you have read, understood, and agree to be bound
                    by these Terms of Service.
                </Text>

                <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
                <Text style={styles.paragraph}>
                    By accessing or using LoanTracker, you agree to these Terms of Service.
                    If you do not agree to these terms, please do not use the application.
                </Text>

                <Text style={styles.sectionTitle}>2. Description of Service</Text>
                <Text style={styles.paragraph}>
                    LoanTracker is a <Text style={styles.bold}>free personal utility application</Text> designed
                    to help individuals track informal loans and repayments between friends, family,
                    and acquaintances. The app is provided as a convenience tool for personal
                    record-keeping only.
                </Text>

                <Text style={styles.sectionTitle}>3. Free Service - No Commercial Relationship</Text>
                <Text style={styles.paragraph}>
                    LoanTracker is provided <Text style={styles.bold}>completely free of charge</Text>.
                    We do not charge any fees, subscription costs, or in-app purchases.
                    There is no commercial relationship between you and the developers of this application.
                    This app is provided purely as a community service tool.
                </Text>

                <Text style={styles.sectionTitle}>4. NOT LEGAL OR FINANCIAL ADVICE</Text>
                <Text style={[styles.paragraph, styles.warning]}>
                    LoanTracker is NOT:{'\n\n'}
                    • A legal service or substitute for legal advice{'\n'}
                    • A financial advisory service{'\n'}
                    • A loan agreement or contract creator{'\n'}
                    • Legal proof of any debt or payment{'\n'}
                    • A substitute for formal banking services{'\n\n'}
                    The information recorded in this app has NO legal standing and cannot be used
                    as evidence in any legal proceeding. For legally binding loan agreements,
                    please consult a licensed attorney.
                </Text>

                <Text style={styles.sectionTitle}>5. User Responsibility</Text>
                <Text style={styles.paragraph}>
                    You are solely responsible for:{'\n\n'}
                    • The accuracy of all data you enter{'\n'}
                    • Verifying calculations before making financial decisions{'\n'}
                    • Maintaining your own legal loan documentation{'\n'}
                    • Protecting your account credentials{'\n'}
                    • Any disputes with counterparties
                </Text>

                <Text style={styles.sectionTitle}>6. Disclaimer of Warranties</Text>
                <Text style={[styles.paragraph, styles.warning]}>
                    THE APPLICATION IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT ANY
                    WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR STATUTORY, INCLUDING
                    BUT NOT LIMITED TO:{'\n\n'}
                    • Warranties of merchantability{'\n'}
                    • Fitness for a particular purpose{'\n'}
                    • Accuracy of calculations{'\n'}
                    • Availability or reliability of the service{'\n'}
                    • Data integrity or security{'\n\n'}
                    We do not warrant that the app will be uninterrupted, error-free, or
                    that any defects will be corrected.
                </Text>

                <Text style={styles.sectionTitle}>7. Limitation of Liability</Text>
                <Text style={[styles.paragraph, styles.warning]}>
                    TO THE FULLEST EXTENT PERMITTED BY LAW, THE DEVELOPERS AND OPERATORS
                    OF LOANTRACKER SHALL NOT BE LIABLE FOR ANY:{'\n\n'}
                    • Direct, indirect, incidental, or consequential damages{'\n'}
                    • Financial losses of any kind{'\n'}
                    • Loss or corruption of data{'\n'}
                    • Disputes between users{'\n'}
                    • Failed or incorrect calculations{'\n'}
                    • Any other damages arising from use of this application{'\n\n'}
                    You use this application entirely at your own risk.
                </Text>

                <Text style={styles.sectionTitle}>8. Data & Privacy</Text>
                <Text style={styles.paragraph}>
                    While we make reasonable efforts to protect your data, we cannot guarantee
                    absolute security. Please refer to our Privacy Policy for details on how
                    we handle your information.
                </Text>

                <Text style={styles.sectionTitle}>9. Service Availability</Text>
                <Text style={styles.paragraph}>
                    We reserve the right to modify, suspend, or discontinue the service at any
                    time without prior notice. We are not liable for any modification, suspension,
                    or discontinuation of the service.
                </Text>

                <Text style={styles.sectionTitle}>10. Indemnification</Text>
                <Text style={styles.paragraph}>
                    You agree to indemnify and hold harmless the developers and operators of
                    LoanTracker from any claims, damages, or expenses arising from your use
                    of the application or violation of these terms.
                </Text>

                <Text style={styles.sectionTitle}>11. Governing Law</Text>
                <Text style={styles.paragraph}>
                    These terms shall be governed by the laws of India. Any disputes shall be
                    subject to the exclusive jurisdiction of courts in India.
                </Text>

                <Text style={styles.sectionTitle}>12. Changes to Terms</Text>
                <Text style={styles.paragraph}>
                    We reserve the right to modify these terms at any time. Continued use of
                    the application after changes constitutes acceptance of the new terms.
                </Text>

                <View style={styles.footer}>
                    <Text style={styles.footerTitle}>Summary</Text>
                    <Text style={styles.footerText}>
                        • LoanTracker is FREE and always will be{'\n'}
                        • It's a personal tracking tool, NOT legal advice{'\n'}
                        • We are NOT responsible for any losses or disputes{'\n'}
                        • Use the app at your own risk{'\n'}
                        • Keep your own legal documentation for real loans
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
        marginBottom: SIZES.SPACING_MD,
    },
    importantBox: {
        backgroundColor: '#FEE2E2',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#EF4444',
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#991B1B',
        marginBottom: SIZES.SPACING_LG,
        lineHeight: 20,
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
    warning: {
        backgroundColor: '#FEF3C7',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
    },
    footer: {
        marginTop: SIZES.SPACING_XL,
        padding: SIZES.SPACING_LG,
        backgroundColor: '#EEF2FF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#C7D2FE',
    },
    footerTitle: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '700',
        color: '#4338CA',
        marginBottom: SIZES.SPACING_SM,
    },
    footerText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#4338CA',
        lineHeight: 22,
    },
});
