import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Button, TextInput, Card, IconButton, SegmentedButtons, RadioButton } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore } from '@/stores/loansStore';
import { invitationService } from '@/services/invitationService';
import { SIZES } from '@/constants/sizes';
import type { Permission, Relationship } from '@/types/domain';

export default function InviteUserModal() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId: string }>();
    const { loans } = useLoansStore();

    const loan = loans.get(loanId || '');

    // Form state
    const [email, setEmail] = useState('');
    const [relationship, setRelationship] = useState<Relationship>('observer');
    const [permission, setPermission] = useState<Permission>('viewer');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const validateEmail = (email: string) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    };

    const handleInvite = async () => {
        setError('');

        if (!email.trim()) {
            setError('Please enter an email address');
            return;
        }

        if (!validateEmail(email)) {
            setError('Please enter a valid email address');
            return;
        }

        if (!loanId) {
            setError('Loan not found');
            return;
        }

        setLoading(true);
        try {
            await invitationService.inviteUser({
                loan_id: loanId,
                invite_email: email.trim().toLowerCase(),
                relationship,
                permission,
            });

            if (typeof window !== 'undefined') {
                window.alert('Invitation sent successfully!');
            }
            router.back();
        } catch (err) {
            console.error('Invite error:', err);
            const message = err instanceof Error ? err.message : 'Failed to send invitation';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    if (!loan) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.centered}>
                    <Text style={styles.errorText}>Loan not found</Text>
                    <Button mode="contained" onPress={() => router.back()}>
                        Go Back
                    </Button>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <IconButton
                    icon="close"
                    size={24}
                    onPress={() => router.back()}
                />
                <Text style={styles.headerTitle}>Invite to Loan</Text>
                <View style={{ width: 48 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.content}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Loan Info */}
                    <Card style={styles.loanCard}>
                        <Card.Content>
                            <Text style={styles.loanName}>{loan.notes || 'Unnamed Loan'}</Text>
                            <Text style={styles.loanInfo}>
                                {loan.currency} {loan.principal_initial.toLocaleString()}
                            </Text>
                        </Card.Content>
                    </Card>

                    {/* Email Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email Address *</Text>
                        <TextInput
                            mode="outlined"
                            placeholder="email@example.com"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            style={styles.input}
                            error={!!error && error.includes('email')}
                        />
                    </View>

                    {/* Relationship */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Their Role in This Loan</Text>
                        <View style={styles.radioGroup}>
                            <RadioButton.Group onValueChange={(v) => setRelationship(v as Relationship)} value={relationship}>
                                <View style={styles.radioRow}>
                                    <RadioButton value="lender" />
                                    <View>
                                        <Text style={styles.radioLabel}>Lender</Text>
                                        <Text style={styles.radioDescription}>They lent money</Text>
                                    </View>
                                </View>
                                <View style={styles.radioRow}>
                                    <RadioButton value="borrower" />
                                    <View>
                                        <Text style={styles.radioLabel}>Borrower</Text>
                                        <Text style={styles.radioDescription}>They borrowed money</Text>
                                    </View>
                                </View>
                                <View style={styles.radioRow}>
                                    <RadioButton value="observer" />
                                    <View>
                                        <Text style={styles.radioLabel}>Observer</Text>
                                        <Text style={styles.radioDescription}>View only, not a party to the loan</Text>
                                    </View>
                                </View>
                            </RadioButton.Group>
                        </View>
                    </View>

                    {/* Permission Level */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Permission Level</Text>
                        <SegmentedButtons
                            value={permission}
                            onValueChange={(v) => setPermission(v as Permission)}
                            buttons={[
                                { value: 'viewer', label: '👁️ Viewer' },
                                { value: 'editor', label: '✏️ Editor' },
                                { value: 'admin', label: '👑 Admin' },
                            ]}
                            style={styles.segmented}
                        />
                        <Text style={styles.permissionHint}>
                            {permission === 'viewer' && 'Can view loan details and transactions'}
                            {permission === 'editor' && 'Can record payments and edit loan'}
                            {permission === 'admin' && 'Full access including inviting/removing others'}
                        </Text>
                    </View>

                    {/* Error */}
                    {error && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorMessage}>{error}</Text>
                        </View>
                    )}

                    <View style={{ height: 100 }} />
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Footer */}
            <View style={styles.footer}>
                <Button
                    mode="outlined"
                    onPress={() => router.back()}
                    style={styles.cancelButton}
                >
                    Cancel
                </Button>
                <Button
                    mode="contained"
                    onPress={handleInvite}
                    loading={loading}
                    disabled={loading || !email}
                    style={styles.submitButton}
                >
                    Send Invite
                </Button>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SIZES.SPACING_XL,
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
    content: {
        flex: 1,
    },
    scrollContent: {
        padding: SIZES.SPACING_LG,
    },
    loanCard: {
        marginBottom: SIZES.SPACING_LG,
        backgroundColor: '#F3F4F6',
    },
    loanName: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
    },
    loanInfo: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: 4,
    },
    inputGroup: {
        marginBottom: SIZES.SPACING_LG,
    },
    label: {
        fontSize: SIZES.FONT_SIZE_SM,
        fontWeight: '500',
        color: '#374151',
        marginBottom: SIZES.SPACING_XS,
    },
    input: {
        backgroundColor: '#FFFFFF',
    },
    radioGroup: {
        marginTop: SIZES.SPACING_XS,
    },
    radioRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SIZES.SPACING_SM,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    radioLabel: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '500',
        color: '#111827',
    },
    radioDescription: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#6B7280',
    },
    segmented: {
        marginTop: SIZES.SPACING_XS,
    },
    permissionHint: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#6B7280',
        marginTop: SIZES.SPACING_SM,
        fontStyle: 'italic',
    },
    errorContainer: {
        backgroundColor: '#FEE2E2',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
    },
    errorMessage: {
        color: '#991B1B',
        fontSize: SIZES.FONT_SIZE_SM,
    },
    errorText: {
        fontSize: SIZES.FONT_SIZE_LG,
        color: '#6B7280',
        marginBottom: SIZES.SPACING_LG,
    },
    footer: {
        flexDirection: 'row',
        padding: SIZES.SPACING_LG,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        gap: SIZES.SPACING_MD,
    },
    cancelButton: {
        flex: 1,
    },
    submitButton: {
        flex: 2,
        backgroundColor: '#6366F1',
    },
});
