'use client';

import React, { useState } from 'react';
import { X, Loader2, Trash2 } from 'lucide-react';
import { createBalanceSheetEntry, updateBalanceSheetEntry, deleteBalanceSheetEntry, CreateBalanceSheetEntryParams, BalanceSheetEntry } from '../services/balanceSheetApi';
import { CustomDateInput } from '@/components/CustomDateInput';


interface AddEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    category: string;
    side: 'asset' | 'liability';
    displayName: string;
    initialData?: BalanceSheetEntry | null;
}


const FIXED_NAME_ENTRIES = [
    'tax payable',
    'tcs payable',
    'tds payable',
    'accounts payable'
];

function isFixedNameEntry(name: string) {
    if (!name) return false;
    return FIXED_NAME_ENTRIES.some(fixedName => name.toLowerCase().includes(fixedName));
}

export default function AddEntryModal({

    isOpen,
    onClose,
    onSuccess,
    category,
    side,
    displayName,
    initialData
}: AddEntryModalProps) {
    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        ledgerName: '',
        amount: '',
        entryDate: new Date().toISOString().split('T')[0],
        description: ''
    });

    React.useEffect(() => {
        if (initialData) {
            setFormData({
                ledgerName: initialData.ledgerName || '',
                amount: initialData.amount?.toString() || '',
                entryDate: initialData.entryDate ? new Date(initialData.entryDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                description: initialData.description || ''
            });
        } else {
            setFormData({
                ledgerName: '',
                amount: '',
                entryDate: new Date().toISOString().split('T')[0],
                description: ''
            });
        }
    }, [initialData, isOpen]);


    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const params: CreateBalanceSheetEntryParams = {
                ledgerName: formData.ledgerName,
                side,
                category,
                amount: parseFloat(formData.amount),
                entryDate: formData.entryDate,
                description: formData.description || `Entry for ${displayName}`
            };

            const entryId = initialData?.id || initialData?._id || initialData?.entryId || initialData?.manualEntryId;


            if (entryId) {
                await updateBalanceSheetEntry(entryId, { ...params, isActive: true });
            } else {
                await createBalanceSheetEntry(params);
            }




            onSuccess();
            onClose();

            // Reset form
            setFormData({
                ledgerName: '',
                amount: '',
                entryDate: new Date().toISOString().split('T')[0],
                description: ''
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to add entry');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        const entryId = initialData?.id || initialData?._id || initialData?.entryId || initialData?.manualEntryId;


        if (!entryId) return;

        setDeleteLoading(true);

        setError(null);

        try {
            await deleteBalanceSheetEntry(entryId);
            onSuccess();

            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to delete entry');
        } finally {

            setDeleteLoading(false);
        }
    };



    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
                <div className="px-8 pt-8 pb-6 flex items-center justify-between border-b border-gray-50">
                    <div>
                        <h3 className="text-xl font-bold text-[#1E293B]">
                            {initialData ? 'Edit Entry' : 'Add New Entry'}
                        </h3>
                        <p className="text-sm text-gray-500 font-medium mt-1">Category: <span className="text-[#4F46E5]">{displayName}</span></p>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors group"
                    >
                        <X className="w-5 h-5 text-gray-400 group-hover:text-gray-600" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {error && (
                        <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Ledger Name</label>
                        <input
                            required
                            type="text"
                            value={formData.ledgerName}
                            onChange={(e) => setFormData({ ...formData, ledgerName: e.target.value })}
                            placeholder="Enter ledger name"
                            disabled={isFixedNameEntry(initialData?.ledgerName || '')}
                            className={`w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-sm font-medium ${isFixedNameEntry(initialData?.ledgerName || '') ? 'opacity-60 cursor-not-allowed grayscale' : ''}`}
                        />
                    </div>


                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Date</label>
                            <CustomDateInput
                                required
                                value={formData.entryDate}
                                onChange={(e) => setFormData({ ...formData, entryDate: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-sm font-medium"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Amount</label>
                            <input
                                required
                                type="number"
                                step="0.01"
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                placeholder="0.00"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-sm font-medium"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Description (Optional)</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Initial capital contribution, etc."
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-sm font-medium resize-none"
                        />
                    </div>

                    <div className="pt-2 flex gap-3">
                        {initialData && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={deleteLoading || loading}
                                className="px-5 py-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all text-sm font-bold flex items-center justify-center gap-2 min-w-[100px] disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Delete Entry"
                            >

                                {deleteLoading ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        <span>Deleting...</span>
                                    </>
                                ) : (
                                    <>
                                        <Trash2 size={18} />
                                        <span>Delete</span>
                                    </>
                                )}
                            </button>
                        )}


                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-[2] px-6 py-3 bg-gray-100 text-gray-600 rounded-2xl hover:bg-gray-200 transition-all text-sm font-bold"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={loading || deleteLoading}
                            type="submit"
                            className="flex-[3] px-6 py-3 bg-[#4F46E5] text-white rounded-2xl hover:bg-[#4338CA] transition-all text-sm font-bold shadow-lg shadow-[#4F46E5]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : (initialData ? 'Update Entry' : 'Add Entry')}
                        </button>
                    </div>

                </form>

            </div >
        </div >
    );
}
