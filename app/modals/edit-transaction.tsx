import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLedgerStore } from '@/stores/ledgerStore';
import { DateInput } from '@/components/shared/DateInput';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { SIZES } from '@/constants/sizes';
import { formatApiDate } from '@/utils/formatting/date';
import { parseCurrencyInput } from '@/utils/formatting/currency';

export default function EditTransactionModal() {
    const router = useRouter();
    const { loanId, transactionId } = useLocalSearchParams<{ loanId: string; transactionId: string }>();
    const { transactionsByLoan, updateTransaction, deleteTransaction, loading } = useLedgerStore();

    const transactions = transactionsByLoan.get(loanId || '') || [];
    const transaction = transactions.find(t => t.id === transactionId);

    console.log('EditTransaction - loanId:', loanId);
    console.log('EditTransaction - transactionId:', transactionId);
    console.log('EditTransaction - transactions count:', transactions.length);
    console.log('EditTransaction - transaction found:', !!transaction);

    const [amount, setAmount] = useState('');
    const [displayAmount, setDisplayAmount] = useState('');
    const [txnDate, setTxnDate] = useState(new Date());
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (transaction) {
            setAmount(transaction.amount.toString());
            setDisplayAmount(transaction.amount.toString());
            setTxnDate(new Date(transaction.txn_date));
            setNotes(transaction.notes || '');
        }
    }, [transaction]);

    const handleAmountChange = (value: string) => {
        const parsed = parseCurrencyInput(value);
        console.log('handleAmountChange:', { value, parsed });

        // Store the actual parsed number, or keep previous if invalid
        if (parsed !== null && parsed >= 0) {
            setAmount(parsed.toString());
        }
        setDisplayAmount(value);
    };

    const handleSave = async () => {
        try {
            setErrors({});

            console.log('=== SAVE CLICKED ===');
            console.log('Current amount state:', amount);
            console.log('Current displayAmount:', displayAmount);

            const amountNum = parseFloat(amount);
            console.log('Parsed amountNum:', amountNum, 'isNaN:', isNaN(amountNum), 'isLteZero:', amountNum <= 0);

            if (isNaN(amountNum) || amountNum <= 0) {
                console.log('❌ Validation failed!');
                setErrors({ amount: 'Please enter a valid amount' });
                return;
            }

            console.log('✅ Validation passed!');

            // Calculate splits based on the original ratio
            // If amount changes, we need to maintain the proportion of principal vs interest
            let splitPrincipal = amountNum;
            let splitInterest = 0;

            if (transaction) {
                const originalAmount = transaction.amount;
                const originalSplitPrincipal = transaction.split_principal || originalAmount;
                const originalSplitInterest = transaction.split_interest || 0;

                // Calculate ratio
                const principalRatio = originalSplitPrincipal / originalAmount;

                // Apply ratio to new amount
                splitPrincipal = amountNum * principalRatio;
                splitInterest = amountNum - splitPrincipal;

                console.log('Split calculation:', {
                    originalAmount,
                    originalSplitPrincipal,
                    originalSplitInterest,
                    newAmount: amountNum,
                    newSplitPrincipal: splitPrincipal,
                    newSplitInterest: splitInterest
                });
            }

            // Build update object with only the fields we're changing
            const updateData: any = {
                amount: amountNum,
                split_principal: splitPrincipal,
                split_interest: splitInterest,
                txn_date: formatApiDate(txnDate),
            };

            // Only add notes if it has a value
            if (notes && notes.trim()) {
                updateData.notes = notes.trim();
            }

            console.log('Sending update:', updateData);

            await updateTransaction(transactionId!, updateData);

            router.back();
        } catch (error) {
            console.error('Update transaction error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to update transaction';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            } else {
                Alert.alert('Error', errorMessage);
            }
        }
    };

    const handleDelete = () => {
        if (typeof window !== 'undefined') {
            if (window.confirm('Are you sure you want to delete this transaction? This cannot be undone.')) {
                performDelete();
            }
        } else {
            Alert.alert(
                'Delete Transaction',
                'Are you sure you want to delete this transaction? This cannot be undone.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: performDelete },
                ]
            );
        }
    };

    const performDelete = async () => {
        try {
            await deleteTransaction(transactionId!);
            router.back();
        } catch (error) {
            console.error('Delete transaction error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to delete transaction';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            } else {
                Alert.alert('Error', errorMessage);
            }
        }
    };

    if (!transaction) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.centered}>
                    <Text style={styles.errorText}>Transaction not found</Text>
                    <Button mode="contained" onPress={() => router.back()}>
                        Go Back
                    </Button>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Breadcrumb items={[{ label: 'Loans' }, { label: 'Edit Transaction' }]} />

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <Text style={styles.title}>Edit Transaction</Text>
                <Text style={styles.subtitle}>Make changes to this payment record</Text>

                <TextInput
                    label="Amount"
                    value={displayAmount}
                    onChangeText={handleAmountChange}
                    mode="outlined"
                    keyboardType="decimal-pad"
                    style={styles.input}
                    error={!!errors.amount}
                    left={<TextInput.Affix text="₹" />}
                />
                {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}

                <DateInput
                    label="Transaction Date"
                    value={txnDate}
                    onChange={(date) => date && setTxnDate(date)}
                />

                <TextInput
                    label="Notes (optional)"
                    value={notes}
                    onChangeText={setNotes}
                    mode="outlined"
                    multiline
                    numberOfLines={3}
                    style={styles.input}
                />

                <View style={styles.buttonContainer}>
                    <Button
                        mode="contained"
                        onPress={handleSave}
                        loading={loading}
                        disabled={loading}
                        style={[styles.button, styles.saveButton]}
                    >
                        Save Changes
                    </Button>

                    <Button
                        mode="outlined"
                        onPress={handleDelete}
                        disabled={loading}
                        style={[styles.button, styles.deleteButton]}
                        textColor="#DC2626"
                    >
                        Delete Transaction
                    </Button>

                    <Button
                        mode="text"
                        onPress={() => router.back()}
                        disabled={loading}
                        style={styles.button}
                    >
                        Cancel
                    </Button>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SIZES.SPACING_LG,
    },
    scroll: {
        flex: 1,
    },
    content: {
        padding: SIZES.SPACING_LG,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 24,
    },
    input: {
        marginBottom: SIZES.SPACING_MD,
    },
    buttonContainer: {
        marginTop: 24,
    },
    button: {
        marginBottom: 12,
    },
    saveButton: {
        backgroundColor: '#6366F1',
    },
    deleteButton: {
        borderColor: '#DC2626',
    },
    errorText: {
        color: '#DC2626',
        fontSize: 12,
        marginTop: -8,
        marginBottom: 8,
        marginLeft: 12,
    },
});
