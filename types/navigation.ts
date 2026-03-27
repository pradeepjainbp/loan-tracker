/**
 * Expo Router navigation types
 */

export type RootStackParamList = {
    index: undefined;
    '(auth)/login': undefined;
    '(auth)/onboarding': undefined;
    '(auth)/claim-invite': { token?: string };
    '(tabs)': undefined;
    'loan/[loanId]': { loanId: string };
    'loan/[loanId]/history': { loanId: string };
    'loan/[loanId]/details': { loanId: string };
    'loan/[loanId]/edit': { loanId: string };
    'loan/[loanId]/share': { loanId: string };
    'modals/create-loan': undefined;
    'modals/record-payment': { loanId: string };
    'modals/invite-user': { loanId: string };
};

declare global {
    namespace ReactNavigation {
        interface RootParamList extends RootStackParamList { }
    }
}
