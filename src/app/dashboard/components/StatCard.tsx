// components/StatCard.tsx
import React from 'react';

interface StatCardProps {
    title: string;
    amount: string;
    icon: React.ReactNode;
    iconBgColor: string;
}

export default function StatCard({ title, amount, icon, iconBgColor }: StatCardProps) {
    return (
        <div className="bg-white p-5 rounded-2xl flex items-center justify-between border">
            <div>
                <p className="text-sm text-gray-500">{title}</p>
                <p className="text-2xl font-bold text-gray-900">₹ {amount}</p>
            </div>
            <div className={`w-12 h-12 flex items-center justify-center rounded-full ${iconBgColor}`}>
                {icon}
            </div>
        </div>
    );
}