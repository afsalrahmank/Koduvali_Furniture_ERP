"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
    Save, Loader2, Info, ArrowLeft, RotateCcw, 
    ShoppingBag, Package, Wallet, Users, Receipt, CreditCard,
    CheckCircle2, AlertCircle
} from 'lucide-react';
import DashboardLayout, { CardGrid } from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import { DashboardProvider } from "@/app/dashboard/context/DashboardContext";
import { getLedgerAccounts, LedgerAccount } from "../chart-of-accounts/services/chartOfAccountsApi";
import { getAccountMapping, updateAccountMapping, resetAccountMapping, AccountMapping } from "./services/accountMappingApi";
import { useAuthContext } from "@/context/AuthContext";
import { FilterSelect } from "@/app/dashboard/reports/components";

const AutoJournalSettingsPage = () => {
    const router = useRouter();
    const { isInitialized } = useAuthContext();
    const [mapping, setMapping] = useState<AccountMapping | null>(null);
    const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    useEffect(() => {
        if (!isInitialized) return;
        const fetchData = async () => {
            try {
                setIsLoading(true);
                const [accs, currentMapping] = await Promise.all([
                    getLedgerAccounts(),
                    getAccountMapping().catch(() => null)
                ]);
                
                setAccounts(accs);
                if (currentMapping) {
                    setMapping(currentMapping);
                } else {
                    setMapping({
                        cashAccount: '', bankAccount: '', accountsReceivable: '',
                        vendorCreditReceivable: '', accountsPayable: '', customerCreditLiability: '',
                        inputCgst: '', inputSgst: '', inputIgst: '',
                        outputCgst: '', outputSgst: '', outputIgst: '',
                        salesAccount: '', salesReturnAccount: '', salesDiscountAccount: '',
                        cogsAccount: '', purchaseReturnAccount: '', generalExpensesAccount: ''
                    });
                }
            } catch (err) {
                console.error('Error fetching data:', err);
                setToast({ message: "Failed to load account settings", type: 'error' });
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [isInitialized]);

    const handleSave = async () => {
        if (!mapping) return;
        try {
            setIsSaving(true);
            await updateAccountMapping(mapping);
            setToast({ message: "Settings saved successfully", type: 'success' });
        } catch (err: unknown) {
            console.error('Error saving settings:', err);
            const message = err instanceof Error ? err.message : "Failed to save settings";
            setToast({ message, type: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = async () => {
        if (!window.confirm("Are you sure you want to reset all mappings to system defaults? This cannot be undone.")) return;
        try {
            setIsResetting(true);
            const defaulted = await resetAccountMapping();
            setMapping(defaulted);
            setToast({ message: "Reset to system defaults complete", type: 'success' });
        } catch (err: unknown) {
            console.error('Error resetting settings:', err);
            const message = err instanceof Error ? err.message : "Failed to reset settings";
            setToast({ message, type: 'error' });
        } finally {
            setIsResetting(false);
        }
    };

    const updateField = (field: keyof AccountMapping, value: string) => {
        if (!mapping) return;
        setMapping({ ...mapping, [field]: value });
    };

    if (isLoading) {
        return (
            <DashboardProvider>
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="flex items-center justify-center py-24">
                        <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
                    </div>
                </DashboardLayout>
            </DashboardProvider>
        );
    }

    const Section = ({ 
        title, 
        description,
        icon: Icon,
        fields 
    }: { 
        title: string, 
        description: string,
        icon: React.ElementType,
        fields: { label: string, key: keyof AccountMapping }[] 
    }) => {
        const accountOptions = [
            { label: 'Select Account', value: '' },
            ...accounts.map(acc => ({
                label: `${acc.code} - ${acc.name}`,
                value: acc.code
            }))
        ];

        return (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transition-all hover:shadow-md">
                <div className="flex items-center gap-3.5 pb-4 mb-6 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-xl bg-[rgba(79,70,229,0.08)] text-[#4F46E5] flex items-center justify-center font-bold shrink-0">
                        <Icon size={20} />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.01em]">{title}</h3>
                        <p className="text-xs text-[#64748B] font-['DM_Sans'] mt-0.5">{description}</p>
                    </div>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {fields.map(f => (
                        <div key={f.key}>
                            <FilterSelect 
                                label={f.label}
                                value={String(mapping?.[f.key] || '')}
                                options={accountOptions}
                                onChange={(value) => updateField(f.key, value)}
                                labelClassName="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2 font-['Inter']"
                                className="w-full"
                            />
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />
                
                {/* ── Page Header ── */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                    <div>
                        <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                            Auto Journal Settings
                        </h2>
                        <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                            Configure system-wide ledger account mappings for automatic journal entry creation
                        </p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <button 
                            onClick={() => router.push('/dashboard/accounting')}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#1E293B] rounded-full text-sm font-semibold hover:bg-gray-50 transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98]"
                        >
                            <ArrowLeft size={16} />
                            Back
                        </button>
                        <button 
                            onClick={handleReset}
                            disabled={isResetting || isSaving}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-50 border border-rose-200 text-[#4F46E5] rounded-full text-sm font-semibold hover:bg-rose-100 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {isResetting ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                            Reset Defaults
                        </button>
                        <button 
                            onClick={handleSave}
                            disabled={isSaving || isResetting}
                            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#4F46E5] text-white rounded-xl text-sm font-bold hover:bg-[#4338CA] transition-all shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            Save Changes
                        </button>
                    </div>
                </div>

                <CardGrid>
                    <div className="grid gap-6 w-full">
                        <Section 
                            title="Sales & Revenue" 
                            description="Configure accounts for sales, returns, and customer discounts"
                            icon={ShoppingBag}
                            fields={[
                                { label: 'Sales Account', key: 'salesAccount' },
                                { label: 'Sales Return', key: 'salesReturnAccount' },
                                { label: 'Sales Discount', key: 'salesDiscountAccount' }
                            ]} 
                        />

                        <Section 
                            title="Purchases & Inventory" 
                            description="Configure accounts for purchases, inventory COGS, and vendor returns"
                            icon={Package}
                            fields={[
                                { label: 'COGS / Purchase Account', key: 'cogsAccount' },
                                { label: 'Purchase Return', key: 'purchaseReturnAccount' }
                            ]} 
                        />

                        <Section 
                            title="Payments & Assets" 
                            description="Configure cash and bank accounts for payment transactions"
                            icon={Wallet}
                            fields={[
                                { label: 'Cash Account', key: 'cashAccount' },
                                { label: 'Bank Account', key: 'bankAccount' }
                            ]} 
                        />

                        <Section 
                            title="Debtors & Creditors" 
                            description="Configure accounts receivable, payable, and customer/vendor credit note balances"
                            icon={Users}
                            fields={[
                                { label: 'Accounts Receivable', key: 'accountsReceivable' },
                                { label: 'Accounts Payable', key: 'accountsPayable' },
                                { label: 'Customer Credit', key: 'customerCreditLiability' },
                                { label: 'Vendor Credit', key: 'vendorCreditReceivable' }
                            ]} 
                        />

                        <Section 
                            title="Input Taxes" 
                            description="Configure tax credit claim accounts for purchase GST"
                            icon={Receipt}
                            fields={[
                                { label: 'Input CGST', key: 'inputCgst' },
                                { label: 'Input SGST', key: 'inputSgst' },
                                { label: 'Input IGST', key: 'inputIgst' }
                            ]} 
                        />

                        <Section 
                            title="Output Taxes" 
                            description="Configure tax liability accounts for sales GST"
                            icon={Receipt}
                            fields={[
                                { label: 'Output CGST', key: 'outputCgst' },
                                { label: 'Output SGST', key: 'outputSgst' },
                                { label: 'Output IGST', key: 'outputIgst' }
                            ]} 
                        />

                        <Section 
                            title="Expenses" 
                            description="Configure default fallback account for general expenses"
                            icon={CreditCard}
                            fields={[
                                { label: 'General Expenses', key: 'generalExpensesAccount' }
                            ]} 
                        />

                        {/* ── Notice & Bottom Action Bar ── */}
                        <div className="mt-4 bg-amber-50/80 border border-amber-200/80 rounded-[16px] p-5 flex items-start gap-4 shadow-sm">
                            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 font-bold mt-0.5">
                                <Info size={18} />
                            </div>
                            <div>
                                <h4 className="text-amber-900 font-bold text-sm mb-1 font-['DM_Sans']">Configuration Notice</h4>
                                <p className="text-amber-800/80 text-xs leading-relaxed font-['DM_Sans']">
                                    Changes to account mappings apply to all newly posted automated transactions (Invoices, Returns, Payments, etc.). 
                                    Existing journal entries remain unchanged. Resetting to defaults will restore standard chart of accounts mapping codes.
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 pt-6 border-t border-gray-100 flex items-center justify-between gap-4">
                            <button 
                                onClick={handleReset}
                                disabled={isResetting || isSaving}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-50 border border-rose-200 text-[#4F46E5] rounded-full text-sm font-semibold hover:bg-rose-100 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                            >
                                {isResetting ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                                Reset Defaults
                            </button>
                            <button 
                                onClick={handleSave}
                                disabled={isSaving || isResetting}
                                className="inline-flex items-center gap-2 px-8 py-3 bg-[#4F46E5] text-white rounded-xl text-sm font-bold hover:bg-[#4338CA] transition-all shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                                Save Changes
                            </button>
                        </div>
                    </div>
                </CardGrid>

                {toast && (
                    <div className={`fixed bottom-8 right-8 z-[100] flex items-center gap-3 px-5 py-3.5 rounded-full text-white shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-300 ${
                        toast.type === 'success' ? 'bg-emerald-600' : 'bg-[#4F46E5]'
                    }`}>
                        {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        <span className="text-sm font-semibold font-['DM_Sans']">{toast.message}</span>
                    </div>
                )}
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AutoJournalSettingsPage;
