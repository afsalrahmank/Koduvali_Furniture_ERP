import { DEMO_MODE } from "@/lib/demo/config";
import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export type AccountType = "savings" | "current" | "overdraft" | "cash";

export interface BankAccountRequest {
    accountName: string;
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    accountType: AccountType;
    ifscCode: string;
    branchName: string;
    openingBalance: number;
}

export interface BankAccountResponse extends BankAccountRequest {
    id: string;
    currentBalance: number;
    isActive: boolean;
    storeId: string;
}

const BANK_ACCOUNTS_URL = `${API_BASE_URL}/payments/bank-accounts`;

export async function createBankAccount(
    payload: BankAccountRequest
): Promise<BankAccountResponse> {
    const response = await authenticatedFetch(BANK_ACCOUNTS_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to create bank account");
    }

    return response.json();
}

export async function getBankAccounts(): Promise<BankAccountResponse[]> {
    if (!DEMO_MODE) return []; // the live API has no bank accounts yet
    try {
        const response = await authenticatedFetch(BANK_ACCOUNTS_URL, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            // If endpoint doesn't exist on backend (404), return empty array
            return [];
        }

        return await response.json();
    } catch {
        return [];
    }
}
