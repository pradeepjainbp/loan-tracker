import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';
import { formatApiDate } from '@/utils/formatting/date';

interface DateInputProps {
    label: string;
    value: Date | undefined;
    onChange: (date: Date | undefined) => void;
    error?: boolean;
    minimumDate?: Date;
    style?: any;
}

export function DateInput({
    label,
    value,
    onChange,
    error,
    minimumDate,
    style
}: DateInputProps) {
    const handleChange = (text: string) => {
        if (!text) {
            onChange(undefined);
            return;
        }

        const date = new Date(text);
        if (!isNaN(date.getTime())) {
            onChange(date);
        }
    };

    if (Platform.OS === 'web') {
        // Use native HTML5 date input on web
        return (
            <View style={[styles.container, style]}>
                <input
                    type="date"
                    value={value ? formatApiDate(value) : ''}
                    onChange={(e) => handleChange(e.target.value)}
                    min={minimumDate ? formatApiDate(minimumDate) : undefined}
                    style={{
                        width: '100%',
                        padding: '16px 12px',
                        fontSize: '16px',
                        border: error ? '2px solid #EF4444' : '1px solid #D1D5DB',
                        borderRadius: '4px',
                        backgroundColor: '#FFFFFF',
                        color: '#111827',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        outline: 'none',
                        cursor: 'pointer',
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = '#6366F1';
                        e.target.style.boxShadow = '0 0 0 2px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                        e.target.style.borderColor = error ? '#EF4444' : '#D1D5DB';
                        e.target.style.boxShadow = 'none';
                    }}
                />
                <label style={{
                    position: 'absolute',
                    top: '-8px',
                    left: '12px',
                    backgroundColor: '#FFFFFF',
                    paddingLeft: '4px',
                    paddingRight: '4px',
                    fontSize: '12px',
                    color: error ? '#EF4444' : '#6B7280',
                    pointerEvents: 'none',
                }}>
                    {label}
                </label>
            </View>
        );
    }

    // Fallback to TextInput for other platforms
    return (
        <TextInput
            label={label}
            value={value ? formatApiDate(value) : ''}
            onChangeText={handleChange}
            mode="outlined"
            style={style}
            placeholder="YYYY-MM-DD"
            error={error}
        />
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
        marginBottom: 12,
    },
});
