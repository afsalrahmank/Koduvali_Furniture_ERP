'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { ChevronDown } from 'lucide-react';
import MainVendorCard from './components/MainVendorCard';
import ContactInformationCard from './components/ContactInformationCard';
import CategoryAccountCreditCard from './components/CategoryAccountCreditCard';
import AreaAgentCard from './components/AreaAgentCard';
import { VendorFormState, CreateVendorRequest } from './types';
import { createVendor, validateVendorData } from './services/vendorApi';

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

export default function CreateVendorPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<VendorFormState>(initialFormState);
  const [expandedCard, setExpandedCard] = useState<CollapsibleKey | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState({
    show: false,
    message: '',
    type: 'error' as 'error' | 'success'
  });
  
  const contactRef = useRef<HTMLElement | null>(null);
  const categoryRef = useRef<HTMLElement | null>(null);
  const areaRef = useRef<HTMLElement | null>(null);

  const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
    setSnackbar({
      show: true,
      message,
      type
    });

    // Auto-hide after 3 seconds
    setTimeout(() => {
      setSnackbar(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  const sectionRefs: Record<CollapsibleKey, React.RefObject<HTMLElement | null>> = {
    contact: contactRef,
    category: categoryRef,
    area: areaRef,
  };

  const handleInputChange = (field: keyof VendorFormState, value: string | string[]) => {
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

  const handleNext = (current: CollapsibleKey) => {
    const idx = cardOrder.indexOf(current);
    const nextKey = cardOrder[idx + 1];
    if (nextKey) {
      openCard(nextKey);
    }
  };

  const handlePrevious = (current: CollapsibleKey) => {
    const idx = cardOrder.indexOf(current);
    const prevKey = cardOrder[idx - 1];
    if (prevKey) {
      openCard(prevKey);
    }
  };

  const toggleCard = (key: CollapsibleKey) => {
    setExpandedCard((prev) => {
      if (prev === key) {
        return null;
      }
      requestAnimationFrame(() => scrollToCard(key));
      return key;
    });
  };

  const handleMainProceed = () => {
    openCard('contact');
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      router.push('/dashboard/vendors');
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

  const handleSubmit = async () => {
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
      const response = await createVendor(apiRequest);
      
      // Success
      console.log('Vendor created successfully:', response);
      
      showSnackbar('Vendor created successfully! Redirecting...', 'success');
      
      // Redirect to vendors page after a short delay
      setTimeout(() => {
        router.push('/dashboard/vendors');
      }, 1500);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create vendor';
      showSnackbar(errorMessage, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6">
        {/* Page Title */}
        <div className="flex flex-col mb-2">
          <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px] mt-4">
            Create Vendor
          </h1>
        </div>

        {/* Main Card */}
        <MainVendorCard 
          data={formData} 
          onChange={handleInputChange} 
          onProceed={handleMainProceed}
          onCancel={handleCancel}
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
                    className={`w-6 h-6 text-[#1E293B] transition-transform ${
                      isOpen ? 'rotate-180' : 'rotate-0'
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
                            onNext={() => handleNext('contact')}
                            onCancel={handleCancel}
                          />
                        );
                      }

                      if (key === 'category') {
                        return (
                          <CategoryAccountCreditCard
                            data={formData}
                            onChange={handleInputChange}
                            onPrevious={() => handlePrevious('category')}
                            onNext={() => handleNext('category')}
                            onCancel={handleCancel}
                          />
                        );
                      }

                      return (
                        <AreaAgentCard
                          data={formData}
                          onChange={handleInputChange}
                          onPrevious={() => handlePrevious('area')}
                          onSubmit={handleSubmit}
                          onCancel={handleCancel}
                          isSubmitting={isSubmitting}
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
              left: 50%; /* Default for mobile */
            }

            @media (min-width: 768px) { /* Tailwind's 'md' breakpoint */
              .snackbar-position {
                /* Center in the right-side form container */
                /* Calculation: 44% (left panel) + 56%/2 (half of right panel) = 72% */
                left: 72%;
              }
            }
          `}</style>
        </div>
      )}
    </DashboardLayout>
  );
}


