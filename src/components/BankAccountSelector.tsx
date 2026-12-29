"use client";

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { SingleValue } from "react-select";
import { getBankAccounts, BankAccountResponse } from "@/app/dashboard/settings/general/services/bankAccountApi";
import AddBankAccountModal from "@/app/dashboard/settings/general/components/AddBankAccountModal";

const Select = dynamic(() => import("react-select"), {
    ssr: false,
    loading: () => (
        <div className="h-10 rounded-lg bg-gray-100 animate-pulse" />
    ),
});

interface BankAccountSelectorProps {
    value: string;
    onChange: (bankAccountId: string) => void;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

const selectStyles = {
    control: (provided: unknown, state: { isFocused: boolean }) => ({
        ...(provided as Record<string, unknown>),
        borderRadius: 8,
        minHeight: 40,
        border: state.isFocused ? "1px solid #4F46E5" : "1px solid #E5E5E5",
        backgroundColor: "#F5F5F5",
        boxShadow: "none",
        paddingLeft: 4,
        fontFamily: "DM Sans",
        fontSize: 14,
        "&:hover": {
            border: state.isFocused ? "1px solid #4F46E5" : "1px solid rgba(79, 70, 229, 0.3)",
        },
    }),
    placeholder: (provided: unknown) => ({
        ...(provided as Record<string, unknown>),
        color: "#94A3B8",
    }),
    menu: (provided: unknown) => ({
        ...(provided as Record<string, unknown>),
        borderRadius: 8,
        overflow: "hidden",
        zIndex: 50,
    }),
    option: (provided: unknown, state: { isSelected: boolean; isFocused: boolean }) => ({
        ...(provided as Record<string, unknown>),
        backgroundColor: state.isSelected
            ? "#4F46E5"
            : state.isFocused
                ? "rgba(79, 70, 229, 0.1)"
                : "transparent",
        color: state.isSelected ? "#FFFFFF" : "#1E293B",
        "&:active": {
            backgroundColor: "rgba(79, 70, 229, 0.2)",
        },
        cursor: "pointer",
        fontFamily: "DM Sans",
        fontSize: 14,
    }),
    singleValue: (provided: unknown) => ({
        ...(provided as Record<string, unknown>),
        color: "#1E293B",
        fontFamily: "DM Sans",
    }),
};

/** The live API has no bank accounts yet, so there is nothing to pick from outside the demo. */
export default function BankAccountSelector(props: BankAccountSelectorProps) {
    return DEMO_MODE ? <Selector {...props} /> : null;
}

function Selector({
    value,
    onChange,
    label = "Select Bank Account",
    placeholder = "Select bank account",
    disabled = false,
    className = "",
}: BankAccountSelectorProps) {
    const [bankAccounts, setBankAccounts] = useState<BankAccountResponse[]>([]);
    const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const fetchAccounts = async () => {
        try {
            setIsLoading(true);
            const data = await getBankAccounts();
            setBankAccounts(data);
        } catch (error) {
            console.error("Failed to fetch bank accounts:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, []);

    const handleChange = (option: unknown) => {
        const typedOption = option as SingleValue<{ value: string; label: string }>;
        if (typedOption?.value === "add_new") {
            setIsAddAccountModalOpen(true);
            return;
        }
        onChange(typedOption?.value ?? "");
    };

    const selectedAccount = bankAccounts.find((acc) => acc.id === value);

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            {label && (
                <label className="text-[#1E293B] font-semibold text-sm">
                    {label}
                </label>
            )}
            <Select
                options={[
                    ...bankAccounts.map((acc) => ({
                        value: acc.id,
                        label: `${acc.accountName} (${acc.bankName})`,
                    })),
                    { value: "add_new", label: "+ Add New Account" },
                ]}
                placeholder={placeholder}
                value={
                    selectedAccount
                        ? {
                            value: selectedAccount.id,
                            label: `${selectedAccount.accountName} (${selectedAccount.bankName})`,
                        }
                        : null
                }
                onChange={handleChange}
                styles={selectStyles}
                isDisabled={disabled || isLoading}
            />

            <AddBankAccountModal
                isOpen={isAddAccountModalOpen}
                onClose={() => setIsAddAccountModalOpen(false)}
                onSuccess={async (newId) => {
                    await fetchAccounts();
                    onChange(newId);
                    setIsAddAccountModalOpen(false);
                }}
            />
        </div>
    );
}
