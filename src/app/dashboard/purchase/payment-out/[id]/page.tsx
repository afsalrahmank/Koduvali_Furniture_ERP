'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { getPaymentOutById, PaymentInRecord } from '../../../customers/services/paymentApi';
import { PaymentContent } from '../../../components/PaymentContent';
import { ArrowLeft } from 'lucide-react';

function PaymentOutDetailPageContent() {
    const { isInitialized } = useAuthContext();
    const params = useParams();
    const router = useRouter();
    const paymentId = params?.id as string;

    const [payment, setPayment] = useState<PaymentInRecord | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadPayment = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await getPaymentOutById(paymentId);
            setPayment(data);
        } catch (err: unknown) {
            console.error('Error fetching payment-out:', err);
            const errorMessage = err instanceof Error ? err.message : 'Failed to load payment record';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [paymentId]);

    useEffect(() => {
        if (isInitialized && paymentId) {
            loadPayment();
        }
    }, [isInitialized, paymentId, loadPayment]);

    const handleBack = () => {
        router.push('/dashboard/purchase/payment-out');
    };

    if (isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex h-screen items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#4F46E5] border-t-transparent shadow-lg" />
                        <span className="text-sm text-gray-500">Loading payment details...</span>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error || !payment) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-4 pt-8 pb-8">
                    <button
                        onClick={handleBack}
                        className="flex items-center gap-2 text-[#4F46E5] hover:text-[#4338CA] transition-colors"
                    >
                        <ArrowLeft size={20} />
                        <span className="font-semibold">Back to Payment Out</span>
                    </button>
                    <div className="rounded-md bg-red-50 p-4 border border-red-200">
                        <h3 className="text-sm font-medium text-red-800">Error loading payment</h3>
                        <div className="mt-2 text-sm text-red-700">
                            <p>{error || 'Payment record not found'}</p>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-2 pt-4 pb-8">
                <div className="flex flex-col gap-3 mb-4">
                    <button
                        onClick={handleBack}
                        className="flex items-center gap-2 text-[#4F46E5] hover:text-[#4338CA] transition-colors w-fit"
                    >
                        <ArrowLeft size={20} />
                        <span className="font-semibold">Back to Payment Out</span>
                    </button>
                    <div className="flex items-center justify-between">
                        <h2 className="text-[26px] font-bold text-[#0F172A]">Payment Out Details</h2>
                    </div>
                </div>
                <div className="flex w-full items-center justify-center">
                    <PaymentContent
                        type="OUT"
                        initialData={payment}
                        viewMode={true}
                        paymentId={paymentId}
                        onCancel={handleBack}
                        onSave={() => {
                            loadPayment();
                        }}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}

export default function PaymentOutDetailPage() {
    return (
        <Suspense fallback={
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex h-screen items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#4F46E5] border-t-transparent shadow-lg" />
                </div>
            </DashboardLayout>
        }>
            <PaymentOutDetailPageContent />
        </Suspense>
    );
}
