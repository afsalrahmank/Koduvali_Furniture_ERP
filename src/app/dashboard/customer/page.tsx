"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { MainCustomerCard } from "../customer/create/components/MainCustomerCard";
import AccountCreditCard from "../customer/create/components/AccountCreditCard";
import type {
  CustomerFormState,
  CreateCustomerRequest,
} from "../customer/create/types";
import { getCustomerById, updateCustomer } from "./services/customerApi";
import { validateCustomerData } from "../customer/create/services/customerApi";
import { DEMO_MODE } from "@/lib/demo/config";
import { useAuthContext } from "@/context/AuthContext";

const initialFormState: CustomerFormState = {
  customerId: "",
  customerCode: "",
  customerName: "",
  phoneNumber: "",
  phoneNumber2: "",
  email: "",
  gstin: "",
  tradeName: "",
  buildingNumber: "",
  placeArea: "",
  street: "",
  city: "",
  country: "",
  state: "",
  pinCode: "",
  shippingAddress: "",
  shippingCity: "",
  shippingState: "",
  shippingCountry: "",
  shippingPinCode: "",
  categories: [],
  types: [],
  openingBalanceAmount: "",
  openingBalanceType: "debit",
  openingBalanceDate: "",
  openingBalanceNote: "",
  accountNumber: "",
  bankName: "",
  branch: "",
  ifscCode: "",
  upiId: "",
  accountPhoneNumber: "",
  isActive: true,
};

/**
 * Parses address string into separate fields
 * Format: "buildingNumber, placeArea, street" or just the full address
 */
function parseAddress(address?: string): {
  buildingNumber: string;
  placeArea: string;
  street: string;
} {
  if (!address || !address.trim()) {
    return { buildingNumber: "", placeArea: "", street: "" };
  }

  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part);

  if (parts.length >= 3) {
    return {
      buildingNumber: parts[0] || "",
      placeArea: parts[1] || "",
      street: parts.slice(2).join(", ") || "",
    };
  } else if (parts.length === 2) {
    return {
      buildingNumber: parts[0] || "",
      placeArea: parts[1] || "",
      street: "",
    };
  } else if (parts.length === 1) {
    return {
      buildingNumber: parts[0] || "",
      placeArea: "",
      street: "",
    };
  }

  return { buildingNumber: "", placeArea: "", street: "" };
}

function CustomerDetailPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isInitialized } = useAuthContext();
  const customerId = searchParams?.get("id");

  const [formData, setFormData] = useState<CustomerFormState>(initialFormState);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAddressExpanded, setIsAddressExpanded] = useState(true);
  const [isAccountExpanded, setIsAccountExpanded] = useState(true);
  const [snackbar, setSnackbar] = useState({
    show: false,
    message: "",
    type: "error" as "error" | "success",
  });

  const addressRef = useRef<HTMLElement | null>(null);
  const accountRef = useRef<HTMLElement | null>(null);

  const showSnackbar = (
    message: string,
    type: "error" | "success" = "error"
  ) => {
    setSnackbar({
      show: true,
      message,
      type,
    });

    setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  // Fetch customer data
  useEffect(() => {
    if (!isInitialized || !customerId) {
      if (!customerId) {
        setError("Customer ID is required");
        setIsLoading(false);
      }
      return;
    }

    const fetchCustomer = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const customer = await getCustomerById(customerId);

        // Parse address
        const { buildingNumber, placeArea, street } = parseAddress(
          customer.address
        );

        // Convert API response to form state
        setFormData({
          customerId: customer.customerCode || "",
          customerCode: customer.customerCode || "",
          customerName: customer.customerName || "",
          phoneNumber: customer.phoneNumber || "",
          phoneNumber2: customer.phoneNumber2 || "",
          email: customer.email || "",
          gstin: customer.gstin || "",
          tradeName: customer.tradeName || "",
          buildingNumber,
          placeArea,
          street,
          city: customer.city || "",
          country: customer.country || "",
          state: customer.state || "",
          pinCode: customer.pinCode || "",
          shippingAddress: customer.shippingAddress || "",
          shippingCity: customer.shippingCity || "",
          shippingState: customer.shippingState || "",
          shippingCountry: customer.shippingCountry || "",
          shippingPinCode: customer.shippingPinCode || "",
          categories: customer.categories || [],
          types: customer.types || [],
          openingBalanceAmount: customer.openingBalanceAmount?.toString() || "",
          openingBalanceType: customer.openingBalanceType || "debit",
          openingBalanceDate: customer.openingBalanceDate || "",
          openingBalanceNote: customer.openingBalanceNote || "",
          accountNumber: customer.accountNumber || "",
          bankName: customer.bankName || "",
          branch: customer.branch || "",
          ifscCode: customer.ifscCode || "",
          upiId: customer.upiId || "",
          accountPhoneNumber: customer.accountPhoneNumber || "",
          isActive: customer.isActive ?? true,
        });
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch customer";
        setError(errorMessage);
        console.error("Error fetching customer:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCustomer();
  }, [isInitialized, customerId]);

  const handleChange = (
    field: keyof CustomerFormState,
    value: string | string[]
  ) => {
    if (!isEditMode) return;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleMainProceed = () => {
    if (!isEditMode) return;
    setIsAddressExpanded(true);
    requestAnimationFrame(() => scrollToSection(addressRef));
  };

  const handleAddressProceed = () => {
    if (!isEditMode) return;
    setIsAccountExpanded(true);
    requestAnimationFrame(() => scrollToSection(accountRef));
  };

  // Convert form data to API request format
  const convertToApiRequest = (
    data: CustomerFormState
  ): CreateCustomerRequest => {
    // Build full address from building number, place/area, and street
    const addressParts = [
      data.buildingNumber,
      data.placeArea,
      data.street,
    ].filter((part) => part?.trim());

    const fullAddress =
      addressParts.length > 0 ? addressParts.join(", ") : undefined;

    const request: CreateCustomerRequest = {
      customerCode: data.customerId,
      customerName: data.customerName,
      phoneNumber: data.phoneNumber,
      // The live API does not know this field yet
      ...(DEMO_MODE && { phoneNumber2: data.phoneNumber2.trim() }),
    };

    // Add optional fields only if they have values
    if (data.email?.trim()) request.email = data.email.trim();
    if (data.gstin?.trim()) request.gstin = data.gstin.trim();
    if (data.tradeName?.trim()) request.tradeName = data.tradeName.trim();
    if (fullAddress) request.address = fullAddress;
    if (data.city?.trim()) request.city = data.city.trim();
    if (data.state?.trim()) request.state = data.state.trim();
    if (data.country?.trim()) request.country = data.country.trim();
    if (data.pinCode?.trim()) request.pinCode = data.pinCode.trim();

    if (data.shippingAddress?.trim()) request.shippingAddress = data.shippingAddress.trim();
    if (data.shippingCity?.trim()) request.shippingCity = data.shippingCity.trim();
    if (data.shippingState?.trim()) request.shippingState = data.shippingState.trim();
    if (data.shippingCountry?.trim()) request.shippingCountry = data.shippingCountry.trim();
    if (data.shippingPinCode?.trim()) request.shippingPinCode = data.shippingPinCode.trim();

    if (data.categories.length > 0) request.categories = data.categories;
    if (data.types.length > 0) request.types = data.types;

    if (data.openingBalanceAmount?.trim()) {
      request.openingBalanceAmount = parseFloat(data.openingBalanceAmount);
      request.openingBalanceType = data.openingBalanceType;
    }
    if (data.openingBalanceDate?.trim())
      request.openingBalanceDate = data.openingBalanceDate.trim();
    if (data.openingBalanceNote?.trim())
      request.openingBalanceNote = data.openingBalanceNote.trim();

    if (data.accountNumber?.trim())
      request.accountNumber = data.accountNumber.trim();
    if (data.bankName?.trim()) request.bankName = data.bankName.trim();
    if (data.branch?.trim()) request.branch = data.branch.trim();
    if (data.ifscCode?.trim()) request.ifscCode = data.ifscCode.trim();
    if (data.upiId?.trim()) request.upiId = data.upiId.trim();
    if (data.accountPhoneNumber?.trim())
      request.accountPhoneNumber = data.accountPhoneNumber.trim();

    request.isActive = data.isActive;

    return request;
  };

  const handleSave = async () => {
    if (!customerId) return;

    // Convert form data to API format
    const apiRequest = convertToApiRequest(formData);

    // Validate required fields
    const validation = validateCustomerData(apiRequest);
    if (!validation.isValid) {
      showSnackbar(validation.errors.join(", "), "error");
      return;
    }

    setIsSaving(true);

    try {
      await updateCustomer(customerId, apiRequest);

      // Success
      showSnackbar("Customer updated successfully!", "success");

      // Switch back to view mode
      setIsEditMode(false);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update customer";
      showSnackbar(errorMessage, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    // Reload customer data to reset form
    if (customerId) {
      setIsLoading(true);
      getCustomerById(customerId)
        .then((customer) => {
          const { buildingNumber, placeArea, street } = parseAddress(
            customer.address
          );
          setFormData({
            customerId: customer.customerCode || "",
            customerCode: customer.customerCode || "",
            customerName: customer.customerName || "",
            phoneNumber: customer.phoneNumber || "",
            phoneNumber2: customer.phoneNumber2 || "",
            email: customer.email || "",
            gstin: customer.gstin || "",
            tradeName: customer.tradeName || "",
            buildingNumber,
            placeArea,
            street,
            city: customer.city || "",
            country: customer.country || "",
            state: customer.state || "",
            pinCode: customer.pinCode || "",
            shippingAddress: customer.shippingAddress || "",
            shippingCity: customer.shippingCity || "",
            shippingState: customer.shippingState || "",
            shippingCountry: customer.shippingCountry || "",
            shippingPinCode: customer.shippingPinCode || "",
            categories: customer.categories || [],
            types: customer.types || [],
            openingBalanceAmount:
              customer.openingBalanceAmount?.toString() || "",
            openingBalanceType: customer.openingBalanceType || "debit",
            openingBalanceDate: customer.openingBalanceDate || "",
            openingBalanceNote: customer.openingBalanceNote || "",
            accountNumber: customer.accountNumber || "",
            bankName: customer.bankName || "",
            branch: customer.branch || "",
            ifscCode: customer.ifscCode || "",
            upiId: customer.upiId || "",
            accountPhoneNumber: customer.accountPhoneNumber || "",
            isActive: customer.isActive ?? true,
          });
          setIsEditMode(false);
        })
        .catch((err) => {
          showSnackbar(
            err instanceof Error
              ? err.message
              : "Failed to reload customer data",
            "error"
          );
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4F46E5] mx-auto mb-4"></div>
            <p className="text-[#64748B]">Loading customer details...</p>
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
            onClick={() => router.push("/dashboard/customers")}
            className="px-6 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA] transition-colors"
          >
            Back to Customers
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex items-center justify-between">
          <h2 className="text-[26px] font-bold text-[#0F172A]">
            Customer Details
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
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? "Saving..." : "Save Customer"}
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
                  onClick={() => router.push("/dashboard/customers")}
                  className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-[#1E293B] border border-[#E5E7EB] hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft size={18} />
                  Go back
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Customer Card */}
        <MainCustomerCard
          data={formData}
          onChange={handleChange}
          onProceed={isEditMode ? handleMainProceed : undefined}
          readOnly={!isEditMode}
        />

        {/* Address Information Section */}
        <section
          ref={addressRef}
          className="bg-white rounded-2xl border border-[rgba(15,23,42,0.05)] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setIsAddressExpanded(!isAddressExpanded)}
            className="w-full flex items-center justify-between px-8 py-5 text-left"
            disabled={!isEditMode && !isAddressExpanded}
          >
            <h3 className="text-[17px] font-semibold text-[#000000]">
              Address Information
            </h3>
            <ChevronDown
              className={`w-5 h-5 transition-transform duration-300 ${isAddressExpanded ? "rotate-180" : ""
                }`}
            />
          </button>

          {isAddressExpanded && (
            <div className="px-8 pb-8">
              <div className="flex flex-col gap-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Building Number
                    </label>
                    <input
                      value={formData.buildingNumber}
                      onChange={(e) =>
                        handleChange("buildingNumber", e.target.value)
                      }
                      placeholder="Enter building number"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Place/Area
                    </label>
                    <input
                      value={formData.placeArea}
                      onChange={(e) =>
                        handleChange("placeArea", e.target.value)
                      }
                      placeholder="Enter place/area"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Street
                    </label>
                    <input
                      value={formData.street}
                      onChange={(e) => handleChange("street", e.target.value)}
                      placeholder="Enter street"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      City
                    </label>
                    <input
                      value={formData.city}
                      onChange={(e) => handleChange("city", e.target.value)}
                      placeholder="Enter city"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Country
                    </label>
                    <input
                      value={formData.country}
                      onChange={(e) => handleChange("country", e.target.value)}
                      placeholder="Enter country"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      State
                    </label>
                    <input
                      value={formData.state}
                      onChange={(e) => handleChange("state", e.target.value)}
                      placeholder="Enter state"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      PIN Code
                    </label>
                    <input
                      value={formData.pinCode}
                      onChange={(e) => handleChange("pinCode", e.target.value)}
                      placeholder="Enter PIN code"
                      readOnly={!isEditMode}
                      disabled={!isEditMode}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${isEditMode
                        ? "focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        : "cursor-not-allowed opacity-60"
                        }`}
                    />
                  </div>
                </div>

                {isEditMode && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddressProceed}
                      className="px-8 py-3 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-base -tracking-[0.32px] hover:bg-[#4338CA] transition-colors"
                    >
                      Proceed to next
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Account & Credit Details Section */}
        <section
          ref={accountRef}
          className="bg-white rounded-2xl border border-[rgba(15,23,42,0.05)] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setIsAccountExpanded(!isAccountExpanded)}
            className="w-full flex items-center justify-between px-8 py-5 text-left"
            disabled={!isEditMode && !isAccountExpanded}
          >
            <h3 className="text-[17px] font-semibold text-[#000000]">
              Account & Credit Details
            </h3>
            <ChevronDown
              className={`w-5 h-5 transition-transform duration-300 ${isAccountExpanded ? "rotate-180" : ""
                }`}
            />
          </button>

          {isAccountExpanded && (
            <div className="px-8 pb-8">
              <AccountCreditCard
                data={formData}
                onChange={handleChange}
                onPrevious={
                  isEditMode
                    ? () => {
                      setIsAddressExpanded(true);
                      scrollToSection(addressRef);
                    }
                    : undefined
                }
                onCancel={undefined}
                readOnly={!isEditMode}
              />
            </div>
          )}
        </section>
      </div>

      {/* Snackbar */}
      {snackbar.show && (
        <div
          className={`fixed bottom-8 z-50 px-6 py-4 rounded-lg shadow-lg transition-all duration-500 ease-in-out snackbar-position ${snackbar.type === "error"
            ? "bg-red-500 text-white"
            : "bg-green-500 text-white"
            }`}
          style={{
            fontFamily: "DM Sans, sans-serif",
            fontSize: "16px",
            fontWeight: 500,
            maxWidth: "400px",
            animation: "slideUpDown 3s ease-in-out forwards",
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

export default function CustomerDetailPage() {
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
      <CustomerDetailPageContent />
    </Suspense>
  );
}
