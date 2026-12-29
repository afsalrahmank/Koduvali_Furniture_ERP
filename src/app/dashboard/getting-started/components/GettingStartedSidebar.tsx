"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

// Types for Getting Started items
export interface TopicItem {
    id: string;
    label: string;
    iconSrc: string;
    heading: string;
    subheading: string;
    videoUrl?: string; // Placeholder for now
    targetPath: string; // The path to redirect to when "Go Back" is clicked
}

interface GettingStartedSidebarProps {
    currentTopicId: string;
    onTopicSelect: (topicId: string) => void;
    topics: TopicItem[];
}

const GettingStartedSidebar: React.FC<GettingStartedSidebarProps> = ({
    currentTopicId,
    onTopicSelect,
    topics
}) => {
    const router = useRouter();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // We only need the main items as per the request ("replica of the sidebar")
    // but mapped to getting started topics.
    // We'll render them linearly for simplicity as the getting started flow is usually linear or topic-based.
    // However, to mimic the sidebar exactly, we should try to group them if needed, but for now a flat list matching the design is safer.

    return (
        <>
            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Mobile Menu Button - Reused from Sidebar.tsx */}
            <button
                className="fixed bottom-6 left-4 z-50 lg:hidden bg-white rounded-lg p-2.5 shadow-lg hover:bg-gray-50 transition-all duration-200"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            <div
                className={`w-[290px] bg-white h-screen fixed left-0 top-0 z-40 flex flex-col sidebar-scrollbar transform transition-all duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
                style={{ scrollbarWidth: 'thin' }}
            >
                {/* Logo Section */}
                <div className="flex justify-center items-center pt-[49px] pb-[60px]">
                    <Image
                        src="/LogoDashboard.svg"
                        alt="Koduvali Furniture"
                        width={185}
                        height={43}
                        className="w-[185px] h-[43px]"
                    />
                </div>

                {/* Topics Menu */}
                <div className="px-[35px] flex flex-col gap-4 flex-1 overflow-y-auto">
                    {topics.map((item) => {
                        const active = currentTopicId === item.id;

                        return (
                            <div
                                key={item.id}
                                className="relative"
                                onClick={() => {
                                    onTopicSelect(item.id);
                                    setIsMobileMenuOpen(false);
                                }}
                            >
                                <div
                                    className={`flex items-center justify-between w-full h-[31px] cursor-pointer transition-colors duration-200 ${active ? 'text-[#4F46E5]' : 'text-[#64748B]'
                                        }`}
                                >
                                    <div className="flex items-center gap-4">
                                        <span
                                            className={`w-[17px] h-[17px] inline-block transition duration-200 ${active ? 'bg-[#4F46E5]' : 'bg-[#64748B]'
                                                }`}
                                            style={{
                                                WebkitMaskImage: `url(${item.iconSrc})`,
                                                maskImage: `url(${item.iconSrc})`,
                                                WebkitMaskRepeat: 'no-repeat',
                                                maskRepeat: 'no-repeat',
                                                WebkitMaskSize: 'contain',
                                                maskSize: 'contain',
                                                WebkitMaskPosition: 'center',
                                                maskPosition: 'center'
                                            }}
                                        />
                                        <span
                                            className={`font-medium text-base leading-[30px] tracking-[-0.02em] ${active ? 'text-[#4F46E5] font-bold' : 'text-[#64748B] font-medium'
                                                }`}
                                        >
                                            {item.label}
                                        </span>
                                    </div>
                                </div>

                                {/* Active indicator */}
                                {active && (
                                    <div className="absolute right-0 top-0 w-[6px] h-[31px] bg-[#4F46E5] rounded-[25px]"></div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Bottom Section - Back to Billing */}
                <div className="px-[33px] pb-6 pt-6 flex flex-col gap-4 bg-white border-t border-gray-50">
                    <div
                        className="relative flex items-center gap-4 cursor-pointer text-[#64748B] hover:text-[#4F46E5] transition-colors duration-200"
                        onClick={() => router.push('/dashboard')}
                    >
                        <ArrowLeft size={20} />
                        <span className="font-medium text-base leading-[30px] tracking-[-0.02em]">
                            Back to Billing
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
};

export default GettingStartedSidebar;
