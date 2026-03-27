import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Button, TextInput, Card, Chip, IconButton } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore } from '@/stores/loansStore';
import { useLedgerStore } from '@/stores/ledgerStore';
import { formatCurrency } from '@/utils/formatting/currency';
import { validatePaymentInput } from '@/utils/validation/loan';
import { generateClientId } from '@/utils/helpers/idempotency';
import { calculateBalance } from '@/utils/calculations/balance';
import { SIZES } from '@/constants/sizes';
import type { RecordPaymentInput } from '@/types/api';

const PAYMENT_METHODS = [
    { value: 'cash', label: '💵 Cash' },
    { value: 'bank', label: '🏦 Bank' },
    { value: 'upi', label: '📱 UPI' },
    { value: 'cheque', label: '📄 Cheque' },
    { value: 'other', label: '📌 Other' },
];

export default function RecordPaymentModal() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId: string }>();
    const { loans } = useLoansStore();
    const { transactionsByLoan, recordPayment, loading } = useLedgerStore();

    const loan = loans.get(loanId || '');
    const loanTransactions = transactionsByLoan.get(loanId || '') || [];

    // Form state
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<string>('cash');
    const [reference, setReference] = useState('');
    const [notes, setNotes] = useState('');
    const [txnDate, setTxnDate] = useState(new Date().toISOString().split('T')[0]);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleSubmit = async () => {
        // Clear previous errors
        setErrors({});

        // Validate input
        const amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) {
            setErrors({ amount: 'Please enter a valid amount greater than 0' });
            return;
        }

        if (!loanId || !loan) {
            setErrors({ general: 'Loan not found' });
            return;
        }

        // Calculate split (interest first, then principal)
        const balance = calculateBalance(loan, loanTransactions);
        const interestOwed = balance.interestAccrued;
        const splitInterest = Math.min(amountNum, interestOwed);
        const splitPrincipal = amountNum - splitInterest;

        const input: RecordPaymentInput = {
            loan_id: loanId,
            txn_date: txnDate,
            amount: amountNum,
            split_principal: splitPrincipal,
            split_interest: splitInterest,
            payment_method: paymentMethod as 'cash' | 'bank' | 'upi' | 'cheque' | 'other',
            reference: reference || null,
            notes: notes || null,
            client_id: generateClientId(),
        };

        // Validate
        const validation = validatePaymentInput(input);
        if (!validation.valid) {
            setErrors(validation.errors);
            const errorMessage = Object.values(validation.errors)[0];
            if (typeof window !== 'undefined') {
                window.alert('Validation Error: ' + errorMessage);
            }
            return;
        }

        try {
            await recordPayment(input);

            // Show success message
            if (typeof window !== 'undefined') {
                window.alert('Success! Payment recorded successfully.');
            }

            router.back();
        } catch (error) {
            console.error('Record payment error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to record payment';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            }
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
                <Text style={styles.headerTitle}>Record Payment</Text>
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
                            <Text style={styles.loanPrincipal}>
                                Principal: {formatCurrency(loan.principal_initial, loan.currency)}
                            </Text>
                        </Card.Content>
                    </Card>

                    {/* Amount Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Payment Amount *</Text>
                        <TextInput
                            mode="outlined"
                            placeholder="0.00"
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="decimal-pad"
                            left={<TextInput.Affix text={loan.currency === 'INR' ? '₹' : '$'} />}
                            style={styles.input}
                            error={!!errors.amount}
                        />
                        {errors.amount && (
                            <Text style={styles.inputError}>{errors.amount}</Text>
                        )}
                    </View>

                    {/* Transaction Date */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Payment Date</Text>
                        <TextInput
                            mode="outlined"
                            placeholder="YYYY-MM-DD"
                            value={txnDate}
                            onChangeText={setTxnDate}
                            style={styles.input}
                        />
                    </View>

                    {/* Payment Method */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Payment Method</Text>
                        <View style={styles.chipContainer}>
                            {PAYMENT_METHODS.map((method) => (
                                <Chip
                                    key={method.value}
                                    selected={paymentMethod === method.value}
                                    onPress={() => setPaymentMethod(method.value)}
                                    style={styles.chip}
                                    showSelectedCheck={false}
                                    mode={paymentMethod === method.value ? 'flat' : 'outlined'}
                                >
                                    {method.label}
                                </Chip>
                            ))}
                        </View>
                    </View>

                    {/* Reference */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Reference / Transaction ID (Optional)</Text>
                        <TextInput
                            mode="outlined"
                            placeholder="e.g., UPI ID, Cheque No."
                            value={reference}
                            onChangeText={setReference}
                            style={styles.input}
                        />
                    </View>

                    {/* Notes */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Notes (Optional)</Text>
                        <TextInput
                            mode="outlined"
                            placeholder="Add any notes about this payment"
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                            numberOfLines={3}
                            style={styles.input}
                        />
                    </View>

                    {/* Spacer */}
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
                    onPress={handleSubmit}
                    loading={loading}
                    disabled={loading || !amount}
                    style={styles.submitButton}
                >
                    Record Payment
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
    loanPrincipal: {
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
    inputError: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#EF4444',
        marginTop: 4,
    },
    errorText: {
        fontSize: SIZES.FONT_SIZE_LG,
        color: '#6B7280',
        marginBottom: SIZES.SPACING_LG,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SIZES.SPACING_SM,
    },
    chip: {
        marginBottom: SIZES.SPACING_XS,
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
