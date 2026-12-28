'use client';

import React from 'react';
import DashboardLayout from '../components/DashboardLayout';
import DashboardHeader from '../components/DashboardHeader';
import { Construction } from 'lucide-react';

export default function StaffManagementPage() {
    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)] w-full">
                <div className="flex flex-col items-center gap-4 p-8 text-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <Construction size={40} className="text-gray-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-[#1E293B]">
                        Staff Management
                    </h1>
                    <p className="text-gray-500 max-w-md">
                        This feature is currently under development. <br />
                        We&apos;re working hard to bring you the best experience.
                    </p>
                    <div className="mt-6 px-4 py-2 bg-pink-50 text-pink-600 rounded-full text-sm font-medium">
                        Coming Soon
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
