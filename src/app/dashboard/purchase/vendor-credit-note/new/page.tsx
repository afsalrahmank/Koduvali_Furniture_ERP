'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { Loader2, Settings, ArrowLeft, Calendar } from 'lucide-react';

import { fetchVendors, VendorApiItem } from '../../../vendors/services/vendorApi';
import { fetchPurchaseInvoices, PurchaseInvoiceApiResponse } from '../../invoice/services/purchaseInvoiceApi';
import { CustomDateInput } from '@/components/CustomDateInput';
import Loader from '@/components/Loader';
import { VendorCreditItemsTable, VendorCreditItem } from './components/VendorCreditItemsTable';
import { VendorCreditSummary } from './components/VendorCreditSummary';
import { accountingApi, LedgerAccount } from '../../../accounting/services/accountingApi';
import { createVendorCreditNote, CreateVendorCreditNoteRequest, VendorCreditNoteResponse } from '../services/vendorCreditNoteApi';
import { getVendorCreditNoteNumberSettings } from '../../../settings/vendor-notes/services/vendorNoteNumberApi';
import { printVendorCreditNote } from '../utils/printVendorCreditNote';
import { numberToWords } from '@/app/dashboard/settings/invoice-options/templates/utils/numberToWords';

// Use dynamic import for react-select to avoid hydration issues


export default function VendorCreditNotePage() {
    const { isInitialized } = useAuthContext();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Vendor Search States
    const [selectedVendor, setSelectedVendor] = useState<VendorApiItem | null>(null);
    const [vendorSearchQuery, setVendorSearchQuery] = useState('');
    const [vendorSuggestions, setVendorSuggestions] = useState<VendorApiItem[]>([]);
    const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);
    const [isLoadingVendors, setIsLoadingVendors] = useState(false);
    const [selectedVendorContact, setSelectedVendorContact] = useState('');
    const vendorSearchRef = React.useRef<HTMLDivElement>(null);
    const [creditNoteNumber, setCreditNoteNumber] = useState('');
    const [creditNoteNumberLoading, setCreditNoteNumberLoading] = useState(true);

    // Order Number (Purchase Invoice) States
    const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoiceApiResponse | null>(null);
    const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
    const [invoiceSuggestions, setInvoiceSuggestions] = useState<PurchaseInvoiceApiResponse[]>([]);
    const [showInvoiceSuggestions, setShowInvoiceSuggestions] = useState(false);
    const [isLoadingInvoices, setIsLoadingInvoices] = useState(false);
    const invoiceSearchRef = React.useRef<HTMLDivElement>(null);

    // Date
    const [creditDate, setCreditDate] = useState(new Date().toISOString().split('T')[0]);

    // Subject
    const [subject, setSubject] = useState('');

    // Accounts Search States
    const [selectedAccount, setSelectedAccount] = useState<LedgerAccount | null>(null);
    const [accountSearchQuery, setAccountSearchQuery] = useState('');
    const [accountSuggestions, setAccountSuggestions] = useState<LedgerAccount[]>([]);
    const [allAccounts, setAllAccounts] = useState<LedgerAccount[]>([]);
    const [showAccountSuggestions, setShowAccountSuggestions] = useState(false);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
    const accountSearchRef = React.useRef<HTMLDivElement>(null);

    // Reverse Charge
    const [reverseCharge, setReverseCharge] = useState(false);

    // Items and Accounting State
    const [items, setItems] = useState<VendorCreditItem[]>([
        {
            id: 'initial-1',
            productId: '',
            itemName: '',
            barcode: '',
            hsnCode: '',
            unit: 'NOS',
            quantity: 1,
            rate: 0,
            discountAmount: 0,
            discountPercent: 0,
            taxPercent: 0,
            taxAmount: 0,
            amount: 0,
            totalAmount: 0,
            reason: ''
        }
    ]);
    const [discountPercent, setDiscountPercent] = useState(0);
    const [adjustment, setAdjustment] = useState(0);

    // Payment Mode States
    const [returnMode, setReturnMode] = useState<'refund' | 'moveToAccount'>('moveToAccount');
    const [paymentMethod, setPaymentMethod] = useState<string>('cash');
    const [paidAmountState, setPaidAmountState] = useState<string>('');
    const [upiTransactionId, setUpiTransactionId] = useState('');
    const [cardTransactionId, setCardTransactionId] = useState('');
    const [chequeRefNo, setChequeRefNo] = useState('');
    const [chequeDate, setChequeDate] = useState('');

    // Both mode states
    const [cashAmount, setCashAmount] = useState<string>('');
    const [upiAmount, setUpiAmount] = useState<string>('');
    const [cardAmount, setCardAmount] = useState<string>('');
    const [chequeAmount, setChequeAmount] = useState<string>('');

    // Calculations
    const subTotal = items.reduce((sum, item) => sum + item.amount, 0);
    const discountAmount = (subTotal * discountPercent) / 100;
    const totalTax = items.reduce((sum, item) => sum + item.taxAmount, 0);
    const totalAmount = subTotal - discountAmount + totalTax + adjustment;

    // Fetch credit note number settings on mount and build auto-preview
    useEffect(() => {
        const loadCreditNoteNumber = async () => {
            try {
                const settings = await getVendorCreditNoteNumberSettings();
                if (settings) {
                    const current = parseInt(settings.currentNumber || settings.startNumber || '1', 10);
                    const total = Math.max(settings.totalLength, 1);
                    const prefixLen = (settings.prefix || '').length;
                    const suffixLen = (settings.suffix || '').length;
                    const padLen = Math.max(total - prefixLen - suffixLen, 1);
                    const padded = `${current}`.padStart(padLen, settings.padWith || '0');
                    setCreditNoteNumber(`${settings.prefix}${padded}${settings.suffix}`);
                }
            } catch {
                // silently ignore — leave field empty
            } finally {
                setCreditNoteNumberLoading(false);
            }
        };
        loadCreditNoteNumber();
    }, []);

    // Fetch Accounts on mount
    useEffect(() => {
        const loadAccounts = async () => {
            try {
                setIsLoadingAccounts(true);
                const res = await accountingApi.getAccounts();
                setAllAccounts(res || []);
                setAccountSuggestions(res || []);
            } catch (error) {
                console.error("Failed to fetch accounts:", error);
            } finally {
                setIsLoadingAccounts(false);
            }
        };
        loadAccounts();
    }, []);

    // Debounced search for purchase invoices (Order Number)
    useEffect(() => {
        if (!invoiceSearchQuery.trim() || !selectedVendor) {
            setInvoiceSuggestions([]);
            setShowInvoiceSuggestions(false);
            return;
        }

        if (selectedInvoice && invoiceSearchQuery === selectedInvoice.invoiceNumber) {
            return;
        }

        setIsLoadingInvoices(true);
        const timeout = setTimeout(async () => {
            try {
                const results = await fetchPurchaseInvoices({
                    search: invoiceSearchQuery,
                    vendorId: selectedVendor.id,
                    limit: 10
                });
                setInvoiceSuggestions(results.data || []);
                setShowInvoiceSuggestions((results.data || []).length > 0);
            } catch (error) {
                console.error('Error fetching invoices:', error);
                setInvoiceSuggestions([]);
            } finally {
                setIsLoadingInvoices(false);
            }
        }, 300);

        return () => clearTimeout(timeout);
    }, [invoiceSearchQuery, selectedVendor, selectedInvoice]);


    // Debounced vendor search
    useEffect(() => {
        if (!vendorSearchQuery.trim() || (selectedVendor && vendorSearchQuery === selectedVendor.vendorName)) {
            setVendorSuggestions([]);
            setShowVendorSuggestions(false);
            return;
        }

        setIsLoadingVendors(true);
        const timeout = setTimeout(async () => {
            try {
                const results = await fetchVendors(vendorSearchQuery);
                setVendorSuggestions(results.data);
                setShowVendorSuggestions(results.data.length > 0);
            } catch (error) {
                console.error('Error fetching vendors:', error);
                setVendorSuggestions([]);
            } finally {
                setIsLoadingVendors(false);
            }
        }, 300);

        return () => clearTimeout(timeout);
    }, [vendorSearchQuery, selectedVendor]);

    // Debounced account search
    useEffect(() => {
        if (!accountSearchQuery.trim()) {
            setAccountSuggestions(allAccounts);
            return;
        }

        if (selectedAccount && accountSearchQuery === (selectedAccount.accountName || selectedAccount.name)) {
            return;
        }

        setIsLoadingAccounts(true);
        const timeout = setTimeout(async () => {
            try {
                const results = await accountingApi.getAccounts({ search: accountSearchQuery });
                setAccountSuggestions(results);
                setShowAccountSuggestions(results.length > 0);
            } catch (error) {
                console.error('Error fetching accounts:', error);
                setAccountSuggestions([]);
            } finally {
                setIsLoadingAccounts(false);
            }
        }, 300);

        return () => clearTimeout(timeout);
    }, [accountSearchQuery, selectedAccount, allAccounts]);

    // Click outside handler for all suggestion dropdowns
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (vendorSearchRef.current && !vendorSearchRef.current.contains(event.target as Node)) {
                setShowVendorSuggestions(false);
            }
            if (accountSearchRef.current && !accountSearchRef.current.contains(event.target as Node)) {
                setShowAccountSuggestions(false);
            }
            if (invoiceSearchRef.current && !invoiceSearchRef.current.contains(event.target as Node)) {
                setShowInvoiceSuggestions(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleVendorSelect = (vendor: VendorApiItem) => {
        setVendorSearchQuery(vendor.vendorName);
        setSelectedVendor(vendor);
        setSelectedVendorContact(vendor.contactNumber || '');
        setShowVendorSuggestions(false);
        // Reset invoice search when vendor changes
        setSelectedInvoice(null);
        setInvoiceSearchQuery('');
        setInvoiceSuggestions([]);
    };

    const handleInvoiceSelect = (invoice: PurchaseInvoiceApiResponse) => {
        setInvoiceSearchQuery(invoice.invoiceNumber);
        setSelectedInvoice(invoice);
        setShowInvoiceSuggestions(false);
    };

    const handleAccountSelect = (account: LedgerAccount) => {
        setAccountSearchQuery(account.accountName || account.name || '');
        setSelectedAccount(account);
        setShowAccountSuggestions(false);
    };

    const handlePrint = (creditNote: VendorCreditNoteResponse) => {
        try {
            printVendorCreditNote({
                creditNoteNumber: creditNote.creditNoteNumber || creditNoteNumber,
                creditNoteDate: creditNote.creditNoteDate || creditDate,
                vendorName: selectedVendor?.vendorName || creditNote.vendorName || '',
                vendorPhone: selectedVendor?.contactNumber || creditNote.vendorPhone,
                vendorAddress: selectedVendor?.address,
                vendorGstin: selectedVendor?.gstin,
                purchaseInvoiceNumber: selectedInvoice?.invoiceNumber || creditNote.purchaseInvoiceNumber,
                reason: creditNote.reason || subject,
                items: ((creditNote.items as VendorCreditItem[]) || items).map((item) => ({
                    itemName: item.itemName,
                    hsnCode: item.hsnCode,
                    unit: item.unit,
                    quantity: item.quantity,
                    rate: item.rate,
                    discountAmount: item.discountAmount,
                    taxPercent: item.taxPercent,
                    taxAmount: item.taxAmount,
                    amount: item.amount || item.totalAmount,
                })),
                subTotal,
                discountAmount: (subTotal * discountPercent) / 100,
                cgstAmount: items.reduce((s, i) => s + i.taxAmount / 2, 0),
                sgstAmount: items.reduce((s, i) => s + i.taxAmount / 2, 0),
                igstAmount: 0,
                totalAmount,
                totalInWords: numberToWords(totalAmount),
            });
        } catch (err) {
            console.error('Failed to print vendor credit note:', err);
        }
    };

    const handleSave = async (saveAsDraft: boolean) => {
        if (!selectedVendor) {
            alert('Please select a vendor');
            return;
        }
        if (items.some(item => !item.productId && !item.itemName)) {
            alert('Please add at least one item');
            return;
        }

        try {
            setIsLoading(true);
            setError(null);
            const finalPaidAmount = returnMode === 'refund' ? (
                paymentMethod === 'both'
                    ? (parseFloat(cashAmount) || 0) + (parseFloat(upiAmount) || 0) + (parseFloat(cardAmount) || 0) + (parseFloat(chequeAmount) || 0)
                    : (parseFloat(paidAmountState) || 0)
            ) : 0;

            let immediateAction = undefined;

            if (returnMode === 'refund') {
                const methodsUsed: string[] = [];
                const notesParts: string[] = [];

                const breakdownCount = (parseFloat(cashAmount) > 0 ? 1 : 0) + (parseFloat(upiAmount) > 0 ? 1 : 0) + (parseFloat(cardAmount) > 0 ? 1 : 0) + (parseFloat(chequeAmount) > 0 ? 1 : 0);

                if (paymentMethod === 'both' && breakdownCount > 1) {
                    if (parseFloat(cashAmount) > 0) {
                        methodsUsed.push('cash');
                        notesParts.push(`${cashAmount} cash`);
                    }
                    if (parseFloat(upiAmount) > 0) {
                        methodsUsed.push('upi');
                        notesParts.push(`${upiAmount} upi`);
                    }
                    if (parseFloat(cardAmount) > 0) {
                        methodsUsed.push('card');
                        notesParts.push(`${cardAmount} card`);
                    }
                    if (parseFloat(chequeAmount) > 0) {
                        methodsUsed.push('check');
                        notesParts.push(`${chequeAmount} check`);
                    }
                } else {
                    // Map UI paymentMethod to payload
                    const mappedMethod = paymentMethod === 'cheque' ? 'check' : paymentMethod;
                    methodsUsed.push(mappedMethod);
                    notesParts.push(`${finalPaidAmount} ${mappedMethod}`);
                }

                immediateAction = {
                    type: "cash_refund",
                    paymentMethods: methodsUsed,
                    appliedAmount: finalPaidAmount,
                    appliedDate: new Date().toISOString(),
                    transactionId: upiTransactionId || cardTransactionId || undefined,
                    checkNumber: chequeRefNo || undefined,
                    notes: notesParts.join(' + ')
                };
            }

            const request: CreateVendorCreditNoteRequest = {
                vendorId: selectedVendor.id,
                sourceType: 'manual',
                totalAmount: totalAmount,
                creditNoteDate: new Date(creditDate).toISOString(),
                creditNoteTime: new Date().toISOString(),
                saveAsDraft: saveAsDraft,
                immediateAction: immediateAction,
                items: items.map((item, index) => ({
                    productId: item.productId || undefined,
                    itemName: item.itemName,
                    barcode: item.barcode || undefined,
                    hsnCode: item.hsnCode || undefined,
                    unit: item.unit || 'NOS',
                    quantity: item.quantity,
                    rate: item.rate,
                    discountAmount: item.discountAmount,
                    discountPercent: item.discountPercent,
                    taxPercent: item.taxPercent,
                    taxAmount: item.taxAmount,
                    totalAmount: item.totalAmount || (item.amount + item.taxAmount),
                    reason: item.reason || undefined,
                    sequenceNumber: index + 1
                }))
            };
            console.log('CREATE VENDOR CREDIT NOTE REQUEST PAYLOAD:', JSON.stringify(request, null, 2));
            const response = await createVendorCreditNote(request);
            handlePrint(response);
            router.push('/dashboard/purchase/vendor-credit-note');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save');
        } finally {
            setIsLoading(false);
        }
    };



    if (!isInitialized) {
        return <Loader message="Initializing..." />;
    }

    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="flex flex-col pb-[120px]" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {/* Page Title Section */}
                <div className="flex flex-col mb-6">
                    <div className="flex items-center justify-between">
                        <h1 className="text-[#1E293B] font-bold text-2xl leading-6 tracking-tight">
                            New Vendor Credit Note
                        </h1>
                        <button
                            onClick={() => router.back()}
                            className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                            aria-label="Go back"
                        >
                            <ArrowLeft size={18} />
                            Go back
                        </button>
                    </div>
                </div>

                {/* Main Form Container */}
                <div className="bg-white rounded-2xl p-8 flex flex-col gap-4 shadow-sm border border-gray-50">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-center gap-2 mb-4">
                            <span className="font-bold">Error:</span>
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Top Section: Header Fields (Left Half & Single Column) */}
                    <div className="flex flex-col gap-4 w-full lg:w-1/2">

                        {/* Vendor Name / ID */}
                        <div className="flex flex-col gap-2 relative" ref={vendorSearchRef}>
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Vendor Name / ID</label>
                            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center border border-transparent focus-within:border-[#4F46E5] transition-colors overflow-hidden">
                                <input
                                    type="text"
                                    value={vendorSearchQuery}
                                    onChange={(e) => setVendorSearchQuery(e.target.value)}
                                    onFocus={() => {
                                        if (vendorSuggestions.length > 0) setShowVendorSuggestions(true);
                                    }}
                                    placeholder="Search vendor name, ID, or mobile..."
                                    className="bg-transparent outline-none w-full text-base leading-[21px] text-[#1E293B] placeholder:text-[#94A3B8] font-medium"
                                />
                                {isLoadingVendors && <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />}
                            </div>

                            {/* Vendor Suggestions Dropdown */}
                            {showVendorSuggestions && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-[110]">
                                    {vendorSuggestions.map((vendor) => (
                                        <div
                                            key={vendor.id}
                                            className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                                            onClick={() => handleVendorSelect(vendor)}
                                        >
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[#1E293B] font-semibold text-sm">
                                                    {vendor.vendorName}
                                                </span>
                                                <div className="flex gap-2 text-xs text-[#64748B]">
                                                    <span>Code: {vendor.vendorCode}</span>
                                                    {vendor.contactNumber && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{vendor.contactNumber}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Display selected vendor contact number */}
                            {selectedVendorContact && (
                                <div className="mt-1">
                                    <span className="text-[#22C55E] text-xs font-semibold uppercase tracking-wider">
                                        Mobile: {selectedVendorContact}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Credit Note # — auto-generated, read-only */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Credit Note #</label>
                            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center justify-between border border-transparent">
                                {creditNoteNumberLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
                                ) : (
                                    <span className="text-[#1E293B] font-medium select-none">
                                        {creditNoteNumber || 'Auto-generated'}
                                    </span>
                                )}
                                <Settings className="w-5 h-5 text-[#4F46E5] ml-2 cursor-pointer flex-shrink-0" onClick={() => window.open('/dashboard/settings/vendor-notes', '_blank')} />
                            </div>
                        </div>

                        {/* Order Number */}
                        <div className="flex flex-col gap-2 relative" ref={invoiceSearchRef}>
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Order Number</label>
                            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center border border-transparent focus-within:border-[#4F46E5] transition-colors overflow-hidden">
                                <input
                                    type="text"
                                    value={invoiceSearchQuery}
                                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                                    onFocus={() => {
                                        if (invoiceSuggestions.length > 0) setShowInvoiceSuggestions(true);
                                    }}
                                    placeholder={selectedVendor ? "Search order number..." : "Select a vendor first"}
                                    disabled={!selectedVendor}
                                    className="bg-transparent outline-none w-full text-base leading-[21px] text-[#1E293B] placeholder:text-[#94A3B8] font-medium disabled:cursor-not-allowed"
                                />
                                {isLoadingInvoices && (
                                    <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
                                )}
                            </div>

                            {/* Order Suggestions Dropdown */}
                            {showInvoiceSuggestions && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-[110]">
                                    {invoiceSuggestions.map((inv) => (
                                        <div
                                            key={inv.id}
                                            className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                                            onClick={() => handleInvoiceSelect(inv)}
                                        >
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[#1E293B] font-semibold text-sm">
                                                    {inv.invoiceNumber}
                                                </span>
                                                <div className="flex justify-between items-center text-xs text-[#64748B]">
                                                    <span>Date: {new Date(inv.invoiceDate).toLocaleDateString()}</span>
                                                    <span className="font-bold text-[#4F46E5]">₹ {Number(inv.totalAmount).toLocaleString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Credit Date */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Credit Date</label>
                            <div className="relative">
                                <CustomDateInput
                                    value={creditDate}
                                    onChange={(e) => setCreditDate(e.target.value)}
                                    className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 pl-6 pr-12 w-full text-[#1E293B] font-medium border border-transparent focus:border-[#4F46E5] transition-colors outline-none cursor-pointer flex items-center justify-end text-right"
                                />
                                <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] pointer-events-none" />
                            </div>
                        </div>

                        {/* Subject */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Subject</label>
                            <textarea
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                maxLength={250}
                                placeholder="Let your vendor know what this credit note is for"
                                className="bg-[rgba(217,217,217,0.16)] rounded-[14px] p-6 text-[#1E293B] font-medium placeholder:text-[#94A3B8] outline-none resize-none h-[120px] border border-transparent focus:border-[#4F46E5] transition-colors"
                            />
                        </div>

                        {/* Accounts */}
                        <div className="flex flex-col gap-2 relative" ref={accountSearchRef}>
                            <label className="text-[#0F172A] font-semibold text-base tracking-tight">Accounts</label>
                            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center border border-transparent focus-within:border-[#4F46E5] transition-colors overflow-hidden">
                                <input
                                    type="text"
                                    value={accountSearchQuery}
                                    onChange={(e) => setAccountSearchQuery(e.target.value)}
                                    onFocus={() => {
                                        setShowAccountSuggestions(true);
                                    }}
                                    onClick={() => {
                                        setShowAccountSuggestions(true);
                                    }}
                                    placeholder="Search accounts..."
                                    className="bg-transparent outline-none w-full text-base leading-[21px] text-[#1E293B] placeholder:text-[#94A3B8] font-medium"
                                />
                                {isLoadingAccounts && <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />}
                            </div>

                            {/* Account Suggestions Dropdown */}
                            {showAccountSuggestions && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-[110]">
                                    {accountSuggestions.map((acc) => (
                                        <div
                                            key={acc.id}
                                            className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                                            onClick={() => handleAccountSelect(acc)}
                                        >
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[#1E293B] font-semibold text-sm">
                                                    {acc.accountName || acc.name}
                                                </span>
                                                <span className="text-xs text-[#64748B]">
                                                    Code: {acc.accountCode || acc.code || 'N/A'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Reverse Charge */}
                        <div className="flex items-center mt-2">
                            <button
                                type="button"
                                onClick={() => setReverseCharge(!reverseCharge)}
                                className="flex items-center gap-3 w-max"
                            >
                                <div
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${reverseCharge
                                        ? "bg-[#4F46E5]"
                                        : "bg-[#E5E5E5]"
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${reverseCharge
                                            ? "translate-x-5"
                                            : "translate-x-1"
                                            }`}
                                    />
                                </div>
                                <div className="flex flex-col text-left">
                                    <span className="text-sm font-semibold text-[#0F172A]">Reverse Charge</span>
                                    <span className="text-xs text-[#94A3B8]">Check if tax applies to you directly.</span>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Middle Section: Item Table */}
                    <div>
                        <VendorCreditItemsTable
                            items={items}
                            onItemsChange={setItems}
                            returnMode={returnMode}
                            setReturnMode={setReturnMode}
                            paymentMethod={paymentMethod}
                            setPaymentMethod={setPaymentMethod}
                            paidAmount={paidAmountState}
                            setPaidAmount={setPaidAmountState}
                            upiTransactionId={upiTransactionId}
                            setUpiTransactionId={setUpiTransactionId}
                            cardTransactionId={cardTransactionId}
                            setCardTransactionId={setCardTransactionId}
                            chequeRefNo={chequeRefNo}
                            setChequeRefNo={setChequeRefNo}
                            chequeDate={chequeDate}
                            setChequeDate={setChequeDate}
                            cashAmount={cashAmount}
                            setCashAmount={setCashAmount}
                            upiAmount={upiAmount}
                            setUpiAmount={setUpiAmount}
                            cardAmount={cardAmount}
                            setCardAmount={setCardAmount}
                            chequeAmount={chequeAmount}
                            setChequeAmount={setChequeAmount}
                        />
                    </div>

                    {/* Bottom Section: Summary & Adjustments */}
                    <div className="mt-8 flex justify-end">
                        <VendorCreditSummary
                            items={items}
                            subTotal={subTotal}
                            discountPercent={discountPercent}
                            onDiscountPercentChange={setDiscountPercent}
                            adjustment={adjustment}
                            onAdjustmentChange={setAdjustment}
                            totalAmount={totalAmount}
                            returnMode={returnMode}
                        />
                    </div>

                </div>
            </div>

            {/* Footer Action Bar (Aligned with FooterActions Pattern) */}
            <div className="fixed bottom-[var(--tabbar,0px)] left-0 lg:left-[260px] right-0 h-20 lg:h-[100px] bg-white border-t border-[#F3F4F6] flex items-center justify-center gap-3 px-4 lg:gap-6 lg:px-10 z-[100] shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.03)]">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="bg-[rgba(148,163,184,0.2)] border border-[#94A3B8] rounded-xl px-8 py-3.5 transition-all hover:bg-[rgba(148,163,184,0.3)] disabled:opacity-50"
                >
                    <span className="text-[#64748B] font-bold text-base">Cancel</span>
                </button>
                <button
                    type="button"
                    onClick={() => handleSave(true)}
                    disabled={isLoading}
                    className="bg-[rgba(79,70,229,0.05)] border border-[#4F46E5] rounded-xl px-8 py-3.5 transition-all hover:bg-[rgba(79,70,229,0.1)] disabled:opacity-50"
                >
                    <span className="text-[#4F46E5] font-bold text-base">{isLoading ? 'Saving...' : 'Save as Draft'}</span>
                </button>
                <button
                    type="button"
                    onClick={() => handleSave(false)}
                    disabled={isLoading}
                    className="bg-[#4F46E5] border border-[#4F46E5] rounded-xl px-10 py-3.5 min-w-[180px] shadow-md shadow-red-100 transition-all hover:brightness-95 disabled:opacity-70"
                >
                    <span className="text-white font-bold text-base">{isLoading ? 'Saving...' : 'Save as Open'}</span>
                </button>
            </div>

        </DashboardLayout>
    );
}
