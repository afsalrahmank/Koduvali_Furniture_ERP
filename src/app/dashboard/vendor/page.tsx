'use client';

import React, { useRef, useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { ChevronDown, ArrowLeft } from 'lucide-react';
import MainVendorCard from './create/components/MainVendorCard';
import ContactInformationCard from './create/components/ContactInformationCard';
import CategoryAccountCreditCard from './create/components/CategoryAccountCreditCard';
import AreaAgentCard from './create/components/AreaAgentCard';
import { VendorFormState, CreateVendorRequest } from './create/types';
import { getVendorById, updateVendor, type VendorApiItem } from '../vendors/services/vendorApi';
import { validateVendorData } from './create/services/vendorApi';
import { useAuthContext } from '@/context/AuthContext';

type CollapsibleKey = 'contact' | 'category' | 'area';

const initialFormState: VendorFormState = {
    // Main Vendor Info
    vendorCode: '',
    vendorName: '',
    contactNumber: '',
    email: '',
    gstin: '',
    tradeName: '',

    // Contact & Address Information
    address: '',
    buildingNumber: '',
    place: '',
    street: '',
    city: '',
    state: '',
    country: '',
    pinCode: '',

    // Additional Contact Persons
    contactPerson1Name: '',
    contactPerson1Phone: '',
    contactPerson2Name: '',
    contactPerson2Phone: '',
    contactPerson3Name: '',
    contactPerson3Phone: '',

    // Category & Department
    departments: [],
    categories: [],
    types: [],

    // Opening Balance
    openingBalanceAmount: '',
    openingBalanceType: 'debit',
    openingBalanceDate: '',
    openingBalanceNote: '',

    // Agent Information
    agentName: '',
    agentPhone1: '',
    agentPhone2: '',
    area: '',

    // Bank Account Details
    accountNumber: '',
    bankName: '',
    branch: '',
    ifscCode: '',
    upiId: '',
    accountPhoneNumber: '',

    // Status
    isActive: true,
};

const collapsedCards: Record<CollapsibleKey, { title: string }> = {
    contact: {
        title: 'Contact & Address Information',
    },
    category: {
        title: 'Category Account & Credit Details',
    },
    area: {
        title: 'Area and Agent',
    },
};

const cardOrder: CollapsibleKey[] = ['contact', 'category', 'area'];

function VendorDetailPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isInitialized } = useAuthContext();
    const vendorId = searchParams?.get('id');

    const [formData, setFormData] = useState<VendorFormState>(initialFormState);
    const [isEditMode, setIsEditMode] = useState(false);
    const [expandedCard, setExpandedCard] = useState<CollapsibleKey | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [snackbar, setSnackbar] = useState({
        show: false,
        message: '',
        type: 'error' as 'error' | 'success'
    });

    const contactRef = useRef<HTMLElement | null>(null);
    const categoryRef = useRef<HTMLElement | null>(null);
    const areaRef = useRef<HTMLElement | null>(null);

    const sectionRefs: Record<CollapsibleKey, React.RefObject<HTMLElement | null>> = {
        contact: contactRef,
        category: categoryRef,
        area: areaRef,
    };

    const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
        setSnackbar({
            show: true,
            message,
            type
        });

        setTimeout(() => {
            setSnackbar(prev => ({ ...prev, show: false }));
        }, 3000);
    };

    // Fetch vendor data
    useEffect(() => {
        if (!isInitialized || !vendorId) {
            if (!vendorId) {
                setError("Vendor ID is required");
                setIsLoading(false);
            }
            return;
        }

        const fetchVendor = async () => {
            try {
                setIsLoading(true);
                setError(null);
                const vendor = await getVendorById(vendorId);

                setFormData({
                    vendorCode: vendor.vendorCode || '',
                    vendorName: vendor.vendorName || vendor.vendorDetails?.vendorName || '',
                    contactNumber: vendor.contactNumber || vendor.vendorDetails?.contactNumber || '',
                    email: vendor.email || vendor.vendorDetails?.email || '',
                    gstin: vendor.gstin || '',
                    tradeName: vendor.tradeName || '',

                    address: vendor.address || '',
                    buildingNumber: vendor.buildingNumber || '',
                    place: vendor.place || '',
                    street: vendor.street || '',
                    city: vendor.city || vendor.vendorDetails?.city || '',
                    state: vendor.state || vendor.vendorDetails?.state || '',
                    country: vendor.country || '',
                    pinCode: vendor.pinCode || '',

                    contactPerson1Name: vendor.contactPerson1Name || '',
                    contactPerson1Phone: vendor.contactPerson1Phone || '',
                    contactPerson2Name: vendor.contactPerson2Name || '',
                    contactPerson2Phone: vendor.contactPerson2Phone || '',
                    contactPerson3Name: vendor.contactPerson3Name || '',
                    contactPerson3Phone: vendor.contactPerson3Phone || '',

                    departments: vendor.departments || [],
                    categories: vendor.categories || [],
                    types: vendor.types || [],

                    openingBalanceAmount: vendor.openingBalanceAmount?.toString() || '',
                    openingBalanceType: vendor.openingBalanceType || 'debit',
                    openingBalanceDate: vendor.openingBalanceDate || '',
                    openingBalanceNote: vendor.openingBalanceNote || '',

                    agentName: vendor.agentName || '',
                    agentPhone1: vendor.agentPhone1 || '',
                    agentPhone2: vendor.agentPhone2 || '',
                    area: vendor.area || '',

                    accountNumber: vendor.accountNumber || '',
                    bankName: vendor.bankName || '',
                    branch: vendor.branch || '',
                    ifscCode: vendor.ifscCode || '',
                    upiId: vendor.upiId || '',
                    accountPhoneNumber: vendor.accountPhoneNumber || '',

                    isActive: vendor.isActive ?? true,
                });

                // Expand first card or all? 
                // In view mode, maybe expand all? Or kept collapsed.
                // Let's keep collapsed to match create page UI, but user can expand.
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to fetch vendor';
                setError(errorMessage);
                console.error('Error fetching vendor:', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchVendor();
    }, [isInitialized, vendorId]);

    const handleInputChange = (field: keyof VendorFormState, value: string | string[]) => {
        if (!isEditMode) return;
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const scrollToCard = (key: CollapsibleKey) => {
        const ref = sectionRefs[key]?.current;
        if (ref) {
            ref.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const openCard = (key: CollapsibleKey) => {
        setExpandedCard(key);
        requestAnimationFrame(() => scrollToCard(key));
    };

    const toggleCard = (key: CollapsibleKey) => {
        setExpandedCard((prev) => {
            if (prev === key) {
                return null; // Collapse if already open
            }
            requestAnimationFrame(() => scrollToCard(key));
            return key;
        });
    };

    // Allow independent toggling in view mode, but sequenced in edit mode?
    // Actually simpler to just allow toggling always.
    // But CustomerPage does sequence in Edit mode.

    const handleNext = (current: CollapsibleKey) => {
        if (!isEditMode) return;
        const idx = cardOrder.indexOf(current);
        const nextKey = cardOrder[idx + 1];
        if (nextKey) {
            openCard(nextKey);
        }
    };

    const handlePrevious = (current: CollapsibleKey) => {
        if (!isEditMode) return;
        const idx = cardOrder.indexOf(current);
        const prevKey = cardOrder[idx - 1];
        if (prevKey) {
            openCard(prevKey);
        }
    };

    const handleMainProceed = () => {
        if (!isEditMode) return;
        openCard('contact');
    };

    const handleCancelEdit = () => {
        if (window.confirm('Are you sure you want to discard changes?')) {
            // Reload or reset logic. Since we don't have original data stored separately, reloading is easiest.
            window.location.reload();
        }
    };

    // Convert form data to API request format
    const convertToApiRequest = (data: VendorFormState): CreateVendorRequest => {
        const request: CreateVendorRequest = {
            vendorCode: data.vendorCode,
            vendorName: data.vendorName,
            contactNumber: data.contactNumber,
        };

        // Add optional fields only if they have values
        if (data.email?.trim()) request.email = data.email.trim();
        if (data.gstin?.trim()) request.gstin = data.gstin.trim();
        if (data.tradeName?.trim()) request.tradeName = data.tradeName.trim();
        if (data.address?.trim()) request.address = data.address.trim();
        if (data.buildingNumber?.trim()) request.buildingNumber = data.buildingNumber.trim();
        if (data.place?.trim()) request.place = data.place.trim();
        if (data.street?.trim()) request.street = data.street.trim();
        if (data.city?.trim()) request.city = data.city.trim();
        if (data.state?.trim()) request.state = data.state.trim();
        if (data.country?.trim()) request.country = data.country.trim();
        if (data.pinCode?.trim()) request.pinCode = data.pinCode.trim();

        if (data.contactPerson1Name?.trim()) request.contactPerson1Name = data.contactPerson1Name.trim();
        if (data.contactPerson1Phone?.trim()) request.contactPerson1Phone = data.contactPerson1Phone.trim();
        if (data.contactPerson2Name?.trim()) request.contactPerson2Name = data.contactPerson2Name.trim();
        if (data.contactPerson2Phone?.trim()) request.contactPerson2Phone = data.contactPerson2Phone.trim();
        if (data.contactPerson3Name?.trim()) request.contactPerson3Name = data.contactPerson3Name.trim();
        if (data.contactPerson3Phone?.trim()) request.contactPerson3Phone = data.contactPerson3Phone.trim();

        if (data.departments.length > 0) request.departments = data.departments;
        if (data.categories.length > 0) request.categories = data.categories;
        if (data.types.length > 0) request.types = data.types;

        if (data.openingBalanceAmount?.trim()) {
            request.openingBalanceAmount = parseFloat(data.openingBalanceAmount);
            request.openingBalanceType = data.openingBalanceType;
        }
        if (data.openingBalanceDate?.trim()) request.openingBalanceDate = data.openingBalanceDate.trim();
        if (data.openingBalanceNote?.trim()) request.openingBalanceNote = data.openingBalanceNote.trim();

        if (data.agentName?.trim()) request.agentName = data.agentName.trim();
        if (data.agentPhone1?.trim()) request.agentPhone1 = data.agentPhone1.trim();
        if (data.agentPhone2?.trim()) request.agentPhone2 = data.agentPhone2.trim();
        if (data.area?.trim()) request.area = data.area.trim();

        if (data.accountNumber?.trim()) request.accountNumber = data.accountNumber.trim();
        if (data.bankName?.trim()) request.bankName = data.bankName.trim();
        if (data.branch?.trim()) request.branch = data.branch.trim();
        if (data.ifscCode?.trim()) request.ifscCode = data.ifscCode.trim();
        if (data.upiId?.trim()) request.upiId = data.upiId.trim();
        if (data.accountPhoneNumber?.trim()) request.accountPhoneNumber = data.accountPhoneNumber.trim();

        request.isActive = data.isActive;

        return request;
    };

    const handleSave = async () => {
        if (!vendorId) return;

        // Convert form data to API format
        const apiRequest = convertToApiRequest(formData);

        // Validate required fields
        const validation = validateVendorData(apiRequest);
        if (!validation.isValid) {
            showSnackbar(validation.errors.join(', '), 'error');
            return;
        }

        setIsSubmitting(true);

        try {
            // Cast apiRequest to Partial<VendorApiItem> since updateVendor expects that
            // But CreateVendorRequest is compatible mostly.
            await updateVendor(vendorId, apiRequest as unknown as Partial<VendorApiItem>);

            // Success
            showSnackbar('Vendor updated successfully!', 'success');

            // Switch back to view mode
            setIsEditMode(false);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to update vendor';
            showSnackbar(errorMessage, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4F46E5] mx-auto mb-4"></div>
                        <p className="text-[#64748B]">Loading vendor details...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                    <p className="text-red-500 text-lg">{error}</p>
                    <button
                        onClick={() => router.push('/dashboard/vendors')}
                        className="px-6 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA] transition-colors"
                    >
                        Back to Vendors
                    </button>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="flex flex-col gap-6 pb-10">
                <div className="sticky top-[80px] lg:top-[92px] z-10 flex items-center justify-between bg-[#F6F7FB] py-4">
                    <h2 className="text-[26px] font-bold text-[#0F172A]">
                        Vendor Details
                    </h2>
                    <div className="flex items-center gap-3">
                        {isEditMode ? (
                            <>
                                <button
                                    onClick={handleCancelEdit}
                                    className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-[#1E293B] border border-[#E5E7EB] hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSubmitting}
                                    className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? 'Saving...' : 'Save Vendor'}
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={() => setIsEditMode(true)}
                                    className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => router.push('/dashboard/vendors')}
                                    className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-[#1E293B] border border-[#E5E7EB] hover:bg-gray-50 transition-colors"
                                >
                                    <ArrowLeft size={18} />
                                    Go back
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Main Card */}
                <MainVendorCard
                    data={formData}
                    onChange={handleInputChange}
                    onProceed={isEditMode ? handleMainProceed : undefined}
                    onCancel={isEditMode ? handleCancelEdit : undefined}
                    readOnly={!isEditMode}
                />

                {/* Collapsible Cards */}
                <div className="flex flex-col gap-4">
                    {(Object.keys(collapsedCards) as CollapsibleKey[]).map((key) => {
                        const config = collapsedCards[key];
                        const isOpen = expandedCard === key;

                        return (
                            <section
                                key={key}
                                ref={sectionRefs[key]}
                                className="bg-white rounded-2xl overflow-hidden border border-[rgba(15,23,42,0.05)]"
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleCard(key)}
                                    className="w-full flex items-center justify-between px-8 py-5 text-left"
                                >
                                    <p className="text-[#0F172A] text-lg font-semibold tracking-[-0.02em]">
                                        {config.title}
                                    </p>
                                    <ChevronDown
                                        className={`w-6 h-6 text-[#1E293B] transition-transform ${isOpen ? 'rotate-180' : 'rotate-0'
                                            }`}
                                    />
                                </button>

                                {isOpen && (
                                    <div className="px-8 pb-8 -mt-2">
                                        {(() => {
                                            if (key === 'contact') {
                                                return (
                                                    <ContactInformationCard
                                                        data={formData}
                                                        onChange={handleInputChange}
                                                        onNext={isEditMode ? () => handleNext('contact') : undefined}
                                                        onPrevious={undefined}
                                                        onCancel={isEditMode ? handleCancelEdit : undefined}
                                                        readOnly={!isEditMode}
                                                    />
                                                );
                                            }

                                            if (key === 'category') {
                                                return (
                                                    <CategoryAccountCreditCard
                                                        data={formData}
                                                        onChange={handleInputChange}
                                                        onPrevious={isEditMode ? () => handlePrevious('category') : undefined}
                                                        onNext={isEditMode ? () => handleNext('category') : undefined}
                                                        onCancel={isEditMode ? handleCancelEdit : undefined}
                                                        readOnly={!isEditMode}
                                                    />
                                                );
                                            }

                                            return (
                                                <AreaAgentCard
                                                    data={formData}
                                                    onChange={handleInputChange}
                                                    onPrevious={isEditMode ? () => handlePrevious('area') : undefined}
                                                    onSubmit={isEditMode ? handleSave : undefined}
                                                    onCancel={isEditMode ? handleCancelEdit : undefined}
                                                    isSubmitting={isSubmitting}
                                                    readOnly={!isEditMode}
                                                />
                                            );
                                        })()}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            </div>

            {/* Snackbar */}
            {snackbar.show && (
                <div
                    className={`fixed bottom-8 z-50 px-6 py-4 rounded-lg shadow-lg transition-all duration-500 ease-in-out snackbar-position ${snackbar.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
                        }`}
                    style={{
                        fontFamily: 'DM Sans, sans-serif',
                        fontSize: '16px',
                        fontWeight: 500,
                        maxWidth: '400px',
                        animation: 'slideUpDown 3s ease-in-out forwards'
                    }}
                >
                    {snackbar.message}
                    <style jsx>{`
            @keyframes slideUpDown {
              0% {
                transform: translateX(-50%) translateY(100px);
                opacity: 0;
              }
              15% {
                transform: translateX(-50%) translateY(0);
                opacity: 1;
              }
              85% {
                transform: translateX(-50%) translateY(0);
                opacity: 1;
              }
              100% {
                transform: translateX(-50%) translateY(100px);
                opacity: 0;
              }
            }

            .snackbar-position {
              left: 50%;
            }

            @media (min-width: 768px) {
              .snackbar-position {
                left: 72%;
              }
            }
          `}</style>
                </div>
            )}
        </DashboardLayout>
    );
}

export default function VendorDetailPage() {
    return (
        <Suspense
            fallback={
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="flex items-center justify-center min-h-[400px]">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4F46E5] mx-auto mb-4"></div>
                            <p className="text-[#64748B]">Loading...</p>
                        </div>
                    </div>
                </DashboardLayout>
            }
        >
            <VendorDetailPageContent />
        </Suspense>
    );
}
