import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore } from '@/stores/loansStore';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { SIZES } from '@/constants/sizes';
import { parseCurrencyInput } from '@/utils/formatting/currency';

export default function EditLoanAmountModal() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId: string }>();
    const { loans, updateLoan, loading } = useLoansStore();

    const loan = loans.get(loanId || '');

    const [amount, setAmount] = useState('');
    const [displayAmount, setDisplayAmount] = useState('');
    const [counterpartyName, setCounterpartyName] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (loan) {
            setAmount(loan.principal_initial.toString());
            setDisplayAmount(loan.principal_initial.toString());
            setCounterpartyName(loan.notes || '');
        }
    }, [loan]);

    const handleAmountChange = (value: string) => {
        const parsed = parseCurrencyInput(value);

        if (parsed !== null && parsed >= 0) {
            setAmount(parsed.toString());
        }
        setDisplayAmount(value);
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const amountNum = parseFloat(amount);
            if (isNaN(amountNum) || amountNum <= 0) {
                setErrors({ amount: 'Please enter a valid amount' });
                return;
            }

            if (!counterpartyName.trim()) {
                setErrors({ name: 'Please enter a name' });
                return;
            }

            await updateLoan(loanId!, {
                principal_initial: amountNum,
                notes: counterpartyName.trim(),
            });

            router.back();
        } catch (error) {
            console.error('Update loan error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to update loan';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            } else {
                Alert.alert('Error', errorMessage);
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
        <SafeAreaView style={styles.container} edges={['top']}>
            <Breadcrumb items={[{ label: 'Loans' }, { label: 'Edit Loan' }]} />

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <Text style={styles.title}>Edit Loan Details</Text>
                <Text style={styles.subtitle}>Update the loan amount and counterparty name</Text>

                <TextInput
                    label="Counterparty Name"
                    value={counterpartyName}
                    onChangeText={setCounterpartyName}
                    mode="outlined"
                    style={styles.input}
                    error={!!errors.name}
                    placeholder="Who is this loan with?"
                />
                {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

                <TextInput
                    label="Initial Principal Amount"
                    value={displayAmount}
                    onChangeText={handleAmountChange}
                    mode="outlined"
                    keyboardType="decimal-pad"
                    style={styles.input}
                    error={!!errors.amount}
                    left={<TextInput.Affix text="₹" />}
                />
                {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}

                <View style={styles.warningBox}>
                    <Text style={styles.warningTitle}>⚠️ Important</Text>
                    <Text style={styles.warningText}>
                        Changing the initial amount will affect all calculations. Make sure this is correct before saving.
                    </Text>
                </View>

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
    warningBox: {
        backgroundColor: '#FEF3C7',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
        marginBottom: 24,
        borderLeftWidth: 4,
        borderLeftColor: '#F59E0B',
    },
    warningTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#92400E',
        marginBottom: 8,
    },
    warningText: {
        fontSize: 14,
        color: '#92400E',
        lineHeight: 20,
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
    errorText: {
        color: '#DC2626',
        fontSize: 12,
        marginTop: -8,
        marginBottom: 8,
        marginLeft: 12,
    },
});
