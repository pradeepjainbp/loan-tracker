import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, SegmentedButtons, Chip } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore } from '@/stores/loansStore';
import { SIZES } from '@/constants/sizes';
import { PRIMARY_CURRENCIES, ADDITIONAL_CURRENCIES, INTEREST_PERIODS, COMPOUNDING_FREQUENCIES } from '@/constants/config';
import { formatApiDate } from '@/utils/formatting/date';
import { formatNumberInput, parseCurrencyInput } from '@/utils/formatting/currency';
import { validateLoanInput } from '@/utils/validation/loan';
import { DateInput } from '@/components/shared/DateInput';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { ContactAutocomplete } from '@/components/contacts/ContactAutocomplete';
import type { SimplifiedContact } from '@/services/googleContactsService';
import type { CreateLoanInput } from '@/types/api';

export default function CreateLoanModal() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId?: string }>();
    const { loans, parties, createLoan, updateLoan, loading } = useLoansStore();

    const isEditMode = !!loanId;
    const loan = loanId ? loans.get(loanId) : undefined;
    const loanParties = loanId ? parties.get(loanId) || [] : [];

    // Form state
    const [step, setStep] = useState(1);
    const [loanType, setLoanType] = useState<'lent' | 'borrowed' | 'observer'>('lent');
    const [counterpartyName, setCounterpartyName] = useState('');
    const [counterpartyEmail, setCounterpartyEmail] = useState('');
    // Observer mode: separate fields for lender and borrower
    const [lenderName, setLenderName] = useState('');
    const [lenderEmail, setLenderEmail] = useState('');
    const [borrowerName, setBorrowerName] = useState('');
    const [borrowerEmail, setBorrowerEmail] = useState('');
    const [amount, setAmount] = useState('');
    const [displayAmount, setDisplayAmount] = useState(''); // Formatted display value
    const [currency, setCurrency] = useState('INR');
    const [startDate, setStartDate] = useState(new Date());
    const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
    const [interestType, setInterestType] = useState<'none' | 'simple' | 'compound'>('none');
    const [interestRate, setInterestRate] = useState('');
    const [interestPeriod, setInterestPeriod] = useState<'day' | 'month' | 'year'>('month');
    const [compoundingFrequency, setCompoundingFrequency] = useState<'daily' | 'monthly' | 'quarterly' | 'yearly'>('yearly');
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showMoreCurrencies, setShowMoreCurrencies] = useState(false);

    // Load existing loan data in edit mode
    useEffect(() => {
        if (isEditMode && loan && loanParties.length > 0) {
            // Determine loan type from parties
            const userParty = loanParties.find(p => p.status === 'active');
            if (userParty) {
                const type = userParty.relationship === 'lender' ? 'lent' :
                    userParty.relationship === 'borrower' ? 'borrowed' : 'observer';
                setLoanType(type);

                // Use display_name field for counterparty name
                if (loan.display_name) {
                    if (type === 'observer') {
                        // Try to parse "Lender → Borrower" format
                        const parts = loan.display_name.split('→').map(s => s.trim());
                        if (parts.length === 2) {
                            setLenderName(parts[0]);
                            setBorrowerName(parts[1]);
                        }
                    } else {
                        setCounterpartyName(loan.display_name);
                    }
                }
            }

            // Set basic fields
            setAmount(loan.principal_initial.toString());
            setDisplayAmount(loan.principal_initial.toString());
            setCurrency(loan.currency);
            setStartDate(new Date(loan.start_date));
            setDueDate(loan.due_date ? new Date(loan.due_date) : undefined);
            setNotes(loan.notes || '');

            // Set interest fields
            setInterestType(loan.interest_type);
            if (loan.interest_rate) {
                setInterestRate((loan.interest_rate * 100).toString());
                if (loan.interest_rate_period) {
                    setInterestPeriod(loan.interest_rate_period);
                }
            }
            if (loan.compounding_frequency) {
                setCompoundingFrequency(loan.compounding_frequency);
            }
        }
    }, [isEditMode, loan, loanParties]);

    const handleNext = () => {
        if (step < 3) {
            setStep(step + 1);
        }
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
        } else {
            router.back();
        }
    };

    // Handle contact selection for counterparty
    const handleCounterpartySelect = (contact: SimplifiedContact) => {
        setCounterpartyName(contact.name);
        if (contact.email) setCounterpartyEmail(contact.email);
    };

    // Handle contact selection for lender (observer mode)
    const handleLenderSelect = (contact: SimplifiedContact) => {
        setLenderName(contact.name);
        if (contact.email) setLenderEmail(contact.email);
    };

    // Handle contact selection for borrower (observer mode)
    const handleBorrowerSelect = (contact: SimplifiedContact) => {
        setBorrowerName(contact.name);
        if (contact.email) setBorrowerEmail(contact.email);
    };

    const handleAmountChange = (value: string) => {
        // Parse the number from the input
        const parsed = parseCurrencyInput(value);
        if (parsed !== null || value === '') {
            setAmount(value);
            // Format for display
            const formatted = formatNumberInput(value, currency);
            setDisplayAmount(formatted);
        }
    };

    const handleCurrencyChange = (newCurrency: string) => {
        setCurrency(newCurrency);
        // Reformat the current amount with new currency
        if (amount) {
            const formatted = formatNumberInput(amount, newCurrency);
            setDisplayAmount(formatted);
        }
    };



    const handleSubmit = async () => {
        console.log('handleSubmit called');

        // Parse amount correctly (remove commas before parsing)
        const parsedAmount = parseCurrencyInput(amount);
        if (parsedAmount === null) {
            Alert.alert('Invalid Amount', 'Please enter a valid amount');
            return;
        }

        const input: Partial<CreateLoanInput> = {
            principal_initial: parsedAmount,
            currency,
            start_date: formatApiDate(startDate),
            due_date: dueDate ? formatApiDate(dueDate) : undefined,
            interest_type: interestType,
            interest_rate: interestType !== 'none' ? parseFloat(interestRate) / 100 : undefined,
            interest_rate_period: interestType !== 'none' ? interestPeriod : undefined,
            compounding_frequency: interestType === 'compound' ? compoundingFrequency : undefined,
            notes,
        };

        // Set relationship and display_name based on loan type
        if (loanType === 'observer') {
            input.creator_relationship = 'observer';
            input.lender_name = lenderName;
            input.lender_email = lenderEmail || undefined;
            input.borrower_name = borrowerName;
            input.borrower_email = borrowerEmail || undefined;
            // For observers, show "Lender → Borrower"
            input.display_name = `${lenderName} → ${borrowerName}`;
        } else {
            input.creator_relationship = loanType === 'lent' ? 'lender' : 'borrower';
            input.counterparty_name = counterpartyName;
            input.counterparty_email = counterpartyEmail || undefined;
            // For lender/borrower, show counterparty name
            input.display_name = counterpartyName;
        }

        const validation = validateLoanInput(input);
        console.log('Validation result:', validation);

        if (!validation.valid) {
            setErrors(validation.errors);
            const errorMessage = Object.values(validation.errors)[0];
            console.error('Validation error:', errorMessage);
            // Use window.alert for web compatibility
            if (typeof window !== 'undefined') {
                window.alert('Validation Error: ' + errorMessage);
            } else {
                Alert.alert('Validation Error', errorMessage);
            }
            return;
        }

        try {
            if (isEditMode) {
                console.log('Updating loan...');
                await updateLoan(loanId!, {
                    principal_initial: parsedAmount,
                    currency,
                    start_date: formatApiDate(startDate),
                    due_date: dueDate ? formatApiDate(dueDate) : null,
                    interest_type: interestType,
                    interest_rate: interestType !== 'none' ? parseFloat(interestRate) / 100 : null,
                    interest_rate_period: interestType !== 'none' ? interestPeriod : null,
                    compounding_frequency: interestType === 'compound' ? compoundingFrequency : null,
                    notes,
                });
                console.log('Loan updated');
            } else {
                console.log('Creating loan...');
                const loan = await createLoan(input as CreateLoanInput);
                console.log('Loan created:', loan);
            }

            // Show success message
            if (typeof window !== 'undefined') {
                window.alert(isEditMode ? 'Loan updated successfully!' : 'Loan created successfully!');
            } else {
                Alert.alert('Success', isEditMode ? 'Loan updated successfully!' : 'Loan created successfully!');
            }

            // Navigate to dashboard (replace to trigger refresh)
            router.replace('/(tabs)/dashboard');
        } catch (error) {
            console.error('Create loan error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to create loan';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            } else {
                Alert.alert('Error', errorMessage);
            }
        }
    };

    const renderStep1 = () => (
        <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Who is this loan with?</Text>

            <SegmentedButtons
                value={loanType}
                onValueChange={(v) => setLoanType(v as 'lent' | 'borrowed' | 'observer')}
                buttons={[
                    { value: 'lent', label: 'I Lent' },
                    { value: 'borrowed', label: 'I Borrowed' },
                    { value: 'observer', label: "I'm Observing" },
                ]}
                style={styles.segment}
            />

            {loanType !== 'observer' ? (
                <>
                    <ContactAutocomplete
                        label="Their Name"
                        value={counterpartyName}
                        onChangeText={setCounterpartyName}
                        onSelect={handleCounterpartySelect}
                        placeholder="Start typing a name..."
                        error={errors.counterparty_name}
                    />

                    <ContactAutocomplete
                        label="Their Email (optional)"
                        value={counterpartyEmail}
                        onChangeText={setCounterpartyEmail}
                        onSelect={handleCounterpartySelect}
                        placeholder="Start typing an email..."
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <Text style={styles.hint}>
                        We'll invite them to track this loan together
                    </Text>
                </>
            ) : (
                <>
                    <Text style={styles.sectionLabel}>Lender Details</Text>
                    <ContactAutocomplete
                        label="Lender's Name"
                        value={lenderName}
                        onChangeText={setLenderName}
                        onSelect={handleLenderSelect}
                        placeholder="Start typing lender's name..."
                        error={errors.lender_name}
                    />
                    <ContactAutocomplete
                        label="Lender's Email (optional)"
                        value={lenderEmail}
                        onChangeText={setLenderEmail}
                        onSelect={handleLenderSelect}
                        placeholder="Start typing lender's email..."
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={styles.sectionLabel}>Borrower Details</Text>
                    <ContactAutocomplete
                        label="Borrower's Name"
                        value={borrowerName}
                        onChangeText={setBorrowerName}
                        onSelect={handleBorrowerSelect}
                        placeholder="Start typing borrower's name..."
                        error={errors.borrower_name}
                    />
                    <ContactAutocomplete
                        label="Borrower's Email (optional)"
                        value={borrowerEmail}
                        onChangeText={setBorrowerEmail}
                        onSelect={handleBorrowerSelect}
                        placeholder="Start typing borrower's email..."
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={styles.hint}>
                        You'll be added as an observer with admin rights. Both parties will be invited.
                    </Text>
                </>
            )}
        </View>
    );

    const renderStep2 = () => {
        // Get currency symbol
        const currencySymbol = [...PRIMARY_CURRENCIES, ...ADDITIONAL_CURRENCIES]
            .find(c => c.code === currency)?.symbol || currency;

        return (
            <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Loan Details</Text>

                <TextInput
                    label="Amount"
                    value={displayAmount || amount}
                    onChangeText={handleAmountChange}
                    mode="outlined"
                    style={styles.input}
                    keyboardType="numeric"
                    error={!!errors.principal_initial}
                    left={<TextInput.Affix text={currencySymbol} />}
                />
                <Text style={styles.hint}>
                    {currency === 'INR' ? 'Format: 12,34,567' : 'Format: 1,234,567'}
                </Text>

                {/* Primary Currencies with Flag Colors */}
                <View style={styles.chipRow}>
                    {PRIMARY_CURRENCIES.map((c) => (
                        <Chip
                            key={c.code}
                            selected={currency === c.code}
                            onPress={() => handleCurrencyChange(c.code)}
                            style={[
                                styles.chip,
                                currency === c.code && {
                                    backgroundColor: c.color + '20',
                                    borderColor: c.color,
                                    borderWidth: 2
                                }
                            ]}
                            textStyle={{
                                color: c.color,
                                fontWeight: currency === c.code ? 'bold' : 'normal'
                            }}
                        >
                            {c.symbol} {c.code}
                        </Chip>
                    ))}

                    {/* More Currencies Button */}
                    <Chip
                        icon={showMoreCurrencies ? 'chevron-up' : 'chevron-down'}
                        onPress={() => setShowMoreCurrencies(!showMoreCurrencies)}
                        style={styles.chip}
                    >
                        More
                    </Chip>
                </View>

                {/* Additional Currencies (Expandable) */}
                {showMoreCurrencies && (
                    <View style={styles.moreCurrenciesContainer}>
                        <Text style={styles.sectionLabel}>Additional Currencies</Text>
                        <View style={styles.chipRow}>
                            {ADDITIONAL_CURRENCIES.map((c) => (
                                <Chip
                                    key={c.code}
                                    selected={currency === c.code}
                                    onPress={() => {
                                        handleCurrencyChange(c.code);
                                        setShowMoreCurrencies(false);
                                    }}
                                    style={styles.chip}
                                >
                                    {c.symbol} {c.code}
                                </Chip>
                            ))}
                        </View>
                    </View>
                )}

                {/* Start Date */}
                <DateInput
                    label="Start Date"
                    value={startDate}
                    onChange={(date) => setStartDate(date || new Date())}
                    style={styles.input}
                />

                {/* Due Date */}
                <DateInput
                    label="Due Date (optional)"
                    value={dueDate}
                    onChange={setDueDate}
                    minimumDate={startDate}
                    style={styles.input}
                />
            </View>
        );
    };

    const renderStep3 = () => (
        <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Interest & Notes</Text>

            <SegmentedButtons
                value={interestType}
                onValueChange={(v) => setInterestType(v as 'none' | 'simple' | 'compound')}
                buttons={[
                    { value: 'none', label: 'No Interest' },
                    { value: 'simple', label: 'Simple' },
                    { value: 'compound', label: 'Compound' },
                ]}
                style={styles.segment}
            />

            {interestType !== 'none' && (
                <>
                    <TextInput
                        label="Interest Rate (%)"
                        value={interestRate}
                        onChangeText={setInterestRate}
                        mode="outlined"
                        style={styles.input}
                        keyboardType="numeric"
                    />

                    <View style={styles.chipRow}>
                        {INTEREST_PERIODS.map((p) => (
                            <Chip
                                key={p.value}
                                selected={interestPeriod === p.value}
                                onPress={() => setInterestPeriod(p.value as typeof interestPeriod)}
                                style={styles.chip}
                            >
                                {p.label}
                            </Chip>
                        ))}
                    </View>

                    {interestType === 'compound' && (
                        <View style={styles.chipRow}>
                            {COMPOUNDING_FREQUENCIES.map((f) => (
                                <Chip
                                    key={f.value}
                                    selected={compoundingFrequency === f.value}
                                    onPress={() => setCompoundingFrequency(f.value as typeof compoundingFrequency)}
                                    style={styles.chip}
                                >
                                    {f.label}
                                </Chip>
                            ))}
                        </View>
                    )}
                </>
            )}

            <TextInput
                label="Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                mode="outlined"
                style={styles.input}
                multiline
                numberOfLines={3}
            />
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Breadcrumb Navigation */}
            <Breadcrumb
                items={[
                    { label: 'Create Loan' },
                ]}
            />

            <View style={styles.header}>
                <Text style={styles.headerTitle}>Create Loan</Text>
                <Text style={styles.stepIndicator}>Step {step} of 3</Text>
            </View>

            <View style={styles.progress}>
                <View style={[styles.progressBar, { width: `${(step / 3) * 100}%` }]} />
            </View>

            <ScrollView style={styles.scroll}>
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
            </ScrollView>

            <View style={styles.footer}>
                <Button mode="outlined" onPress={handleBack} style={styles.button}>
                    {step === 1 ? 'Cancel' : 'Back'}
                </Button>
                <Button
                    mode="contained"
                    onPress={step === 3 ? handleSubmit : handleNext}
                    style={styles.button}
                    loading={loading}
                >
                    {step === 3 ? (isEditMode ? 'Update Loan' : 'Create Loan') : 'Next'}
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SIZES.SPACING_LG,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    headerTitle: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '600',
        color: '#111827',
    },
    stepIndicator: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    progress: {
        height: 4,
        backgroundColor: '#E5E7EB',
    },
    progressBar: {
        height: '100%',
        backgroundColor: '#6366F1',
    },
    scroll: {
        flex: 1,
    },
    stepContent: {
        padding: SIZES.SPACING_LG,
    },
    stepTitle: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
        marginBottom: SIZES.SPACING_LG,
    },
    segment: {
        marginBottom: SIZES.SPACING_LG,
    },
    input: {
        marginBottom: SIZES.SPACING_MD,
        backgroundColor: '#FFFFFF',
    },
    hint: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: -8,
    },
    sectionLabel: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
        marginTop: SIZES.SPACING_MD,
        marginBottom: SIZES.SPACING_SM,
    },
    moreCurrenciesContainer: {
        backgroundColor: '#F9FAFB',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
        marginBottom: SIZES.SPACING_MD,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SIZES.SPACING_SM,
        marginBottom: SIZES.SPACING_LG,
    },
    chip: {
        marginBottom: SIZES.SPACING_XS,
    },
    footer: {
        flexDirection: 'row',
        padding: SIZES.SPACING_LG,
        gap: SIZES.SPACING_MD,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
    },
    button: {
        flex: 1,
    },
});
