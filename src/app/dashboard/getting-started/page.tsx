'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { PaymentModalProvider, usePaymentModal } from '@/app/dashboard/context/PaymentModalContext';
import { PaymentModal } from '@/app/dashboard/components/PaymentModal';
import GettingStartedSidebar, { TopicItem } from './components/GettingStartedSidebar';

// Define the getting started topics
const gettingStartedTopics: TopicItem[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        iconSrc: '/DashboardIcon.svg',
        heading: 'Getting Started with Dashboard',
        subheading: 'A quick overview to help you understand and navigate your main dashboard features.',
        videoUrl: 'https://www.youtube.com/embed/placeholder', // Placeholder
        targetPath: '/dashboard'
    },
    {
        id: 'sale',
        label: 'Sale',
        iconSrc: '/SaleIcon.svg',
        heading: 'How to Manage Sales',
        subheading: 'Learn how to create invoices, manage customers, and track your sales efficiently.',
        videoUrl: 'https://www.youtube.com/embed/placeholder',
        targetPath: '/dashboard/sale/invoice'
    },
    {
        id: 'purchase',
        label: 'Purchase',
        iconSrc: '/PurchaseIcon.svg',
        heading: 'Managing Purchases',
        subheading: 'Understand the purchase workflow, from vendor management to purchase orders.',
        videoUrl: 'https://www.youtube.com/embed/placeholder',
        targetPath: '/dashboard/purchase/invoice'
    },
    {
        id: 'report',
        label: 'Report',
        iconSrc: '/ReportsIcon.svg',
        heading: 'Analytics and Reports',
        subheading: 'Dive deep into your business data with comprehensive reports and analytics.',
        targetPath: '/dashboard/reports/sale'
    },
    {
        id: 'credit',
        label: 'Credit',
        iconSrc: '/CreditIcon.svg',
        heading: 'Credit Management',
        subheading: 'Track customer credits and manage your receivables effectively.',
        targetPath: '/dashboard/credit'
    },
    {
        id: 'stock-review',
        label: 'Stock Review',
        iconSrc: '/StockIcon.svg',
        heading: 'Inventory & Stock Review',
        subheading: 'Keep track of your inventory levels and perform stock reviews.',
        targetPath: '/dashboard/stock-review'
    },
    {
        id: 'total-expenses',
        label: 'Total Expenses',
        iconSrc: '/TotalExpenseIcon.svg',
        heading: 'Expense Tracking',
        subheading: 'Monitor your business expenses and control costs.',
        targetPath: '/dashboard/expenses'
    },
    {
        id: 'settings',
        label: 'Settings',
        iconSrc: '/settingsIcon.svg',
        heading: 'System Settings',
        subheading: 'Configure your billing settings, user roles, and preferences.',
        targetPath: '/dashboard/settings'
    }
];

function GettingStartedContent() {
    const router = useRouter();
    const [currentTopicId, setCurrentTopicId] = useState<string>('dashboard');
    const { isOpen, modalType, closeModal } = usePaymentModal();

    const currentTopic = gettingStartedTopics.find(t => t.id === currentTopicId) || gettingStartedTopics[0];

    const handleGoBack = () => {
        router.push('/dashboard');
    };

    return (
        <div className="flex h-screen bg-[#F6F7FB] font-sans">
            {/* Sidebar Replica */}
            <GettingStartedSidebar
                currentTopicId={currentTopicId}
                onTopicSelect={setCurrentTopicId}
                topics={gettingStartedTopics}
            />

            {/* Main Content Area */}
            <main className="flex-1 overflow-auto transition-all duration-300 relative lg:ml-[290px]">
                <div className="w-full p-4 sm:p-6 lg:px-[27px] lg:py-0">
                    {/* Dashboard Header - Includes User Profile etc. */}
                    <DashboardHeader />

                    {/* Page Content */}
                    <div className="mt-4 bg-white rounded-2xl border border-[#EEF0F4] p-8 min-h-[calc(100vh-140px)]">
                        <div className="flex justify-between items-start mb-6">
                            <div className="max-w-2xl">
                                <h2 className="text-[24px] font-bold text-[#1E293B] mb-2">{currentTopic.heading}</h2>
                                <p className="text-[#94A3B8] text-[15px]">{currentTopic.subheading}</p>
                            </div>
                            <button
                                onClick={handleGoBack}
                                className="bg-[#4F46E5] hover:bg-[#4338CA] text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors"
                            >
                                Go Back to Billing
                            </button>
                        </div>

                        {/* Video Placeholder */}
                        <div className="w-full aspect-video bg-[#D9D9D9] rounded-xl flex items-center justify-center overflow-hidden">
                            {currentTopic.videoUrl && currentTopic.videoUrl !== 'https://www.youtube.com/embed/placeholder' ? (
                                <iframe
                                    width="100%"
                                    height="100%"
                                    src={currentTopic.videoUrl}
                                    title={currentTopic.heading}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="w-full h-full"
                                ></iframe>
                            ) : (
                                <div className="text-center text-gray-500">
                                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p className="text-lg font-medium">Video Coming Soon</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Payment Modals - Rendered inside main content area */}
                {modalType && (modalType === 'IN' || modalType === 'OUT') && (
                    <PaymentModal
                        isOpen={isOpen}
                        onClose={closeModal}
                        type={modalType as 'IN' | 'OUT'}
                    />
                )}
            </main>
        </div>
    );
}

export default function GettingStartedPage() {
    return (
        <PaymentModalProvider>
            <GettingStartedContent />
        </PaymentModalProvider>
    );
}
