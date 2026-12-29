"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Printer, Search, X } from "lucide-react";
import { OpticalPrescription } from "@/app/dashboard/sale/new/components/OpticalPrescription";
import type {
  OpticalPrescriptionState,
  EyePrescriptionRow,
  EyeSide,
  DistanceType,
  PrescriptionField,
} from "@/app/dashboard/sale/new/components/OpticalPrescription";
import {
  fetchCustomers,
  CustomerApiItem,
} from "@/app/dashboard/sale/new/services/customerApi";
import { createEyeTest } from "@/app/dashboard/sale/new/services/eyeTestApi";
import { printSaleInvoice } from "@/app/dashboard/sale/new/utils/printInvoice";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { useAuth } from "@/hooks/useAuth";

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DropdownPosition = {
  top: number;
  left: number;
  width: number;
};

const emptyRow = (): EyePrescriptionRow => ({
  sph: "",
  cyl: "",
  axis: "",
  va: "",
  pdr: "",
});

const emptyPrescription = (): OpticalPrescriptionState => ({
  right: { far: emptyRow(), near: emptyRow() },
  left: { far: emptyRow(), near: emptyRow() },
});

function toOptionalNumber(v: string): number | undefined {
  const trimmed = v.trim();
  if (!trimmed) return undefined;
  const n = parseFloat(trimmed);
  return isNaN(n) ? undefined : n;
}

function toOptionalInteger(v: string): number | undefined {
  const trimmed = v.trim();
  if (!trimmed) return undefined;
  const n = parseFloat(trimmed);
  return isNaN(n) ? undefined : Math.round(n);
}

function joinAddressParts(parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(", ");
}

export const AddServiceModal: React.FC<AddServiceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { invoiceSettings, printSettings } = useSettingsContext();
  const { store } = useAuth();

  // ── form state ─────────────────────────────────────────────────────────────
  const [serviceType, setServiceType] = useState<"opticals" | "">("");
  const [prescription, setPrescription] = useState<OpticalPrescriptionState>(
    emptyPrescription()
  );
  const [doctorsName, setDoctorsName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({ open: false, message: "", type: "success" });

  // ── customer search ─────────────────────────────────────────────────────────
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerApiItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerApiItem | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [customerDropdownPosition, setCustomerDropdownPosition] =
    useState<DropdownPosition | null>(null);
  const [serviceDropdownPosition, setServiceDropdownPosition] =
    useState<DropdownPosition | null>(null);
  const customerRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<HTMLDivElement>(null);
  const customerDropdownRef = useRef<HTMLDivElement>(null);
  const serviceDropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateDropdownPosition = useCallback(
    (ref: React.RefObject<HTMLDivElement | null>, setter: (value: DropdownPosition | null) => void) => {
      const element = ref.current;
      if (!element) {
        setter(null);
        return;
      }

      const rect = element.getBoundingClientRect();
      setter({
        top: rect.bottom + 8,
        left: rect.left,
        width: rect.width,
      });
    },
    []
  );

  // ── close dropdown on outside click ────────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        customerRef.current &&
        !customerRef.current.contains(target) &&
        !customerDropdownRef.current?.contains(target)
      ) {
        setShowCustomerDropdown(false);
      }
      if (
        serviceRef.current &&
        !serviceRef.current.contains(target) &&
        !serviceDropdownRef.current?.contains(target)
      ) {
        setShowServiceDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!showCustomerDropdown && !showServiceDropdown) return;

    const syncPositions = () => {
      if (showCustomerDropdown) {
        updateDropdownPosition(customerRef, setCustomerDropdownPosition);
      }
      if (showServiceDropdown) {
        updateDropdownPosition(serviceRef, setServiceDropdownPosition);
      }
    };

    syncPositions();
    window.addEventListener("resize", syncPositions);
    window.addEventListener("scroll", syncPositions, true);
    return () => {
      window.removeEventListener("resize", syncPositions);
      window.removeEventListener("scroll", syncPositions, true);
    };
  }, [showCustomerDropdown, showServiceDropdown, updateDropdownPosition]);

  // ── auto-hide snackbar ──────────────────────────────────────────────────────
  useEffect(() => {
    if (snackbar.open) {
      const t = setTimeout(
        () => setSnackbar((s) => ({ ...s, open: false })),
        3000
      );
      return () => clearTimeout(t);
    }
  }, [snackbar.open]);

  // ── reset on close ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setServiceType("");
    setPrescription(emptyPrescription());
    setDoctorsName("");
    setCustomerQuery("");
    setSelectedCustomer(null);
    setCustomerResults([]);
    setShowCustomerDropdown(false);
    setShowServiceDropdown(false);
    setCustomerDropdownPosition(null);
    setServiceDropdownPosition(null);
  };

  // ── customer search debounce ────────────────────────────────────────────────
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (selectedCustomer && customerQuery === selectedCustomer.customerName) {
      return;
    }
    if (!customerQuery.trim()) {
      setCustomerResults([]);
      setShowCustomerDropdown(false);
      return;
    }
    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await fetchCustomers(customerQuery);
        setCustomerResults(results);
        setShowCustomerDropdown(true);
        updateDropdownPosition(customerRef, setCustomerDropdownPosition);
      } catch {
        setCustomerResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  }, [customerQuery, selectedCustomer, updateDropdownPosition]);

  const handleCustomerSelect = (c: CustomerApiItem) => {
    setSelectedCustomer(c);
    setCustomerQuery(c.customerName);
    setShowCustomerDropdown(false);
    setCustomerResults([]);
    setCustomerDropdownPosition(null);
  };

  const clearSelectedCustomer = () => {
    setSelectedCustomer(null);
    setCustomerQuery("");
    setCustomerResults([]);
    setShowCustomerDropdown(false);
    setCustomerDropdownPosition(null);
  };

  // ── prescription change ─────────────────────────────────────────────────────
  const handlePrescriptionChange = useCallback(
    (
      side: EyeSide,
      distance: DistanceType,
      field: PrescriptionField,
      value: string
    ) => {
      setPrescription((prev) => ({
        ...prev,
        [side]: {
          ...prev[side],
          [distance]: {
            ...prev[side][distance],
            [field]: value,
          },
        },
      }));
    },
    []
  );

  // ── axis validation ─────────────────────────────────────────────────────────
  const validateAxis = (): string | null => {
    const axisFields = [
      { label: "Right FAR AXIS", value: prescription.right.far.axis },
      { label: "Right ADD AXIS", value: prescription.right.near.axis },
      { label: "Left FAR AXIS", value: prescription.left.far.axis },
      { label: "Left ADD AXIS", value: prescription.left.near.axis },
    ];
    for (const { label, value } of axisFields) {
      const trimmed = value.trim();
      if (!trimmed) continue;
      if (!/^\d+$/.test(trimmed)) {
        return `${label} must be a whole number between 0 and 180`;
      }
      const n = Number(trimmed);
      if (n < 0 || n > 180) {
        return `${label} must be between 0 and 180`;
      }
    }
    return null;
  };

  // ── company info helpers ────────────────────────────────────────────────────
  const getLogoDataUrl = (logo?: string): string | undefined => {
    if (!logo) return undefined;
    if (logo.startsWith("data:")) return logo;
    return `data:image/png;base64,${logo}`;
  };

  const companyName =
    (invoiceSettings?.saleInvoiceShowCompanyName &&
      (invoiceSettings?.saleInvoicePrintCompanyName ||
        printSettings?.printCompanyName ||
        store?.storeName)) ||
    store?.storeName ||
    "";

  const companyLogo =
    invoiceSettings?.saleInvoiceShowCompanyLogo &&
      invoiceSettings?.saleInvoicePrintCompanyLogo
      ? getLogoDataUrl(invoiceSettings.saleInvoicePrintCompanyLogo)
      : undefined;

  const companyAddress =
    (invoiceSettings?.saleInvoiceShowCompanyAddress &&
      (invoiceSettings?.saleInvoicePrintCompanyAddress ||
        printSettings?.printCompanyAddress)) ||
    printSettings?.printCompanyAddress ||
    "";

  const companyPhone =
    (invoiceSettings?.saleInvoiceShowCompanyPhone &&
      (invoiceSettings?.saleInvoicePrintCompanyPhone ||
        printSettings?.printCompanyPhone)) ||
    printSettings?.printCompanyPhone ||
    "";

  const companyGstin =
    (invoiceSettings?.saleInvoiceShowCompanyGstNumber &&
      (invoiceSettings?.saleInvoicePrintCompanyGstNumber ||
        printSettings?.printCompanyGstNumber)) ||
    printSettings?.printCompanyGstNumber ||
    "";

  const customerAddress = selectedCustomer
    ? joinAddressParts([
      selectedCustomer.address,
      selectedCustomer.city,
      selectedCustomer.state,
      selectedCustomer.country,
      selectedCustomer.pinCode,
    ])
    : "";

  // ── main save + print action ────────────────────────────────────────────────
  const handleSaveAndPrint = async () => {
    // Validation
    if (!selectedCustomer) {
      setSnackbar({
        open: true,
        message: "Please select a customer",
        type: "error",
      });
      return;
    }
    if (serviceType !== "opticals") {
      setSnackbar({
        open: true,
        message: "Please select a service type",
        type: "error",
      });
      return;
    }
    if (!doctorsName.trim()) {
      setSnackbar({
        open: true,
        message: "Please enter the doctor's name",
        type: "error",
      });
      return;
    }

    // Axis validation
    const axisError = validateAxis();
    if (axisError) {
      setSnackbar({ open: true, message: axisError, type: "error" });
      return;
    }

    setIsSaving(true);

    const presc = prescription;
    const farPdRight = toOptionalNumber(presc.right.far.pdr);
    const farPdLeft = toOptionalNumber(presc.left.far.pdr);
    const nearPdRight = toOptionalNumber(presc.right.near.pdr);
    const nearPdLeft = toOptionalNumber(presc.left.near.pdr);
    const customer = selectedCustomer;
    const customerAddressValue = customerAddress;
    const customerPhoneValue = customer?.phoneNumber || "";
    const customerGstinValue = customer?.gstin || "";
    const doctorNameValue = doctorsName.trim();
    const prescriptionForPrint = {
      right: {
        far: { ...presc.right.far },
        near: { ...presc.right.near },
      },
      left: {
        far: { ...presc.left.far },
        near: { ...presc.left.near },
      },
    };

    try {
      // POST eye test
      await createEyeTest({
        customerId: customer.id,
        customerName: customer.customerName,
        customerPhone: customer.phoneNumber || undefined,
        doctorName: doctorNameValue,
        testDate: new Date().toISOString().split("T")[0],
        rightSphere: toOptionalNumber(presc.right.far.sph),
        rightCylinder: toOptionalNumber(presc.right.far.cyl),
        rightAxis: toOptionalInteger(presc.right.far.axis),
        rightVision: presc.right.far.va.trim() || undefined,
        rightAddSphere: toOptionalNumber(presc.right.near.sph),
        rightAddCylinder: toOptionalNumber(presc.right.near.cyl),
        rightAddAxis: toOptionalInteger(presc.right.near.axis),
        rightAddVision: presc.right.near.va.trim() || undefined,
        rightAddPd: nearPdRight,
        leftSphere: toOptionalNumber(presc.left.far.sph),
        leftCylinder: toOptionalNumber(presc.left.far.cyl),
        leftAxis: toOptionalInteger(presc.left.far.axis),
        leftVision: presc.left.far.va.trim() || undefined,
        leftAddSphere: toOptionalNumber(presc.left.near.sph),
        leftAddCylinder: toOptionalNumber(presc.left.near.cyl),
        leftAddAxis: toOptionalInteger(presc.left.near.axis),
        leftAddVision: presc.left.near.va.trim() || undefined,
        leftAddPd: nearPdLeft,
        pdRight: farPdRight,
        pdLeft: farPdLeft,
        pdNear:
          nearPdRight !== undefined && nearPdLeft !== undefined
            ? nearPdRight + nearPdLeft
            : undefined,
      });

      // Print prescription using Template5
      printSaleInvoice(
        "template5",
        {
          paperSize: "A5",
          orientation: "landscape",
          visibleColumns: [],
          companyName: companyName,
          companyAddress: companyAddress,
          companyPhone: companyPhone,
          companyGstin: companyGstin,
          companyLogo: companyLogo,
          customerName: customer.customerName,
          customerAddress: customerAddressValue,
          customerPhone: customerPhoneValue,
          customerGstin: customerGstinValue,
          invoiceDate: new Date().toISOString(),
          items: [],
          subTotal: 0,
          total: 0,
          paymentMade: 0,
          balanceDue: 0,
          opticalPrescription: {
            ophthalmologist: doctorNameValue,
            right: prescriptionForPrint.right,
            left: prescriptionForPrint.left,
          },
          documentTitle: "PRESCRIPTION",
        },
        () => {
          // Print complete callback
          setSnackbar({
            open: true,
            message: "Service saved successfully!",
            type: "success",
          });
        }
      );

      // Reset immediately so the form is ready for next entry without waiting for print dialog close
      resetForm();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save service";
      setSnackbar({ open: true, message, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-end lg:items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999 }}
      onClick={onClose}
    >
      <div
        className="relative w-full bg-white rounded-t-3xl lg:rounded-2xl shadow-xl max-lg:max-h-[90dvh] max-lg:overflow-y-auto lg:overflow-visible pb-[env(safe-area-inset-bottom)]"
        style={{ maxWidth: "820px" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-8 pt-7 pb-4 border-b border-gray-100">
          <h2
            className="text-[17px] font-semibold text-black"
            style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
          >
            Add Service
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <svg
              className="w-5 h-5 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="px-8 py-6 flex flex-col gap-5 overflow-visible">
          {/* Customer Search */}
          <div className="flex flex-col gap-1.5">
            <label
              className="text-[16px] font-semibold leading-[21px] text-[#0F172A]"
              style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
            >
              Customer <span className="text-red-500">*</span>
            </label>
            <div className="relative w-full" ref={customerRef}>
              <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center gap-3 border border-[rgba(148,163,184,0.25)]">
                <Search size={16} className="text-[#94A3B8] shrink-0" />
                <input
                  type="text"
                  className="flex-1 bg-transparent border-none outline-none text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8]"
                  style={{ fontFamily: "DM Sans" }}
                  placeholder="Search customer name..."
                  value={customerQuery}
                  onChange={(e) => {
                    setCustomerQuery(e.target.value);
                    if (
                      selectedCustomer &&
                      e.target.value !== selectedCustomer.customerName
                    ) {
                      setSelectedCustomer(null);
                    }
                  }}
                  onFocus={() => {
                    if (customerResults.length > 0) {
                      updateDropdownPosition(customerRef, setCustomerDropdownPosition);
                      setShowCustomerDropdown(true);
                    }
                  }}
                />
                {selectedCustomer && (
                  <button
                    type="button"
                    onClick={clearSelectedCustomer}
                    className="text-[#94A3B8] hover:text-[#64748B] transition-colors"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Customer Dropdown */}
            </div>
          </div>

          {/* Service Type */}
          <div className="flex flex-col gap-1.5">
            <label
              className="text-[16px] font-semibold leading-[21px] text-[#0F172A]"
              style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
            >
              Service Type <span className="text-red-500">*</span>
            </label>
            <div
              className="relative h-[48px] w-[369px] max-w-full"
              ref={serviceRef}
            >
              <button
                type="button"
                onClick={() => {
                  updateDropdownPosition(serviceRef, setServiceDropdownPosition);
                  setShowServiceDropdown((prev) => !prev);
                }}
                className="flex h-full w-full items-center justify-between rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] leading-[21px] text-[#0F172A] border border-[rgba(148,163,184,0.25)]"
                style={{ fontFamily: "DM Sans" }}
              >
                <span className={serviceType ? "text-[#0F172A]" : "text-[#94A3B8]"}>
                  {serviceType === "opticals" ? "Opticals" : "Select service type"}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-[#64748B] transition-transform ${showServiceDropdown ? "rotate-180" : ""}`}
                />
              </button>

            </div>
          </div>

          {/* Optical Prescription Form */}
          {serviceType === "opticals" && (
            <OpticalPrescription
              value={prescription}
              doctorsName={doctorsName}
              onDoctorsNameChange={setDoctorsName}
              onChange={handlePrescriptionChange}
              disabled={false}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-8 pb-7 pt-2 flex items-center justify-end gap-3 border-t border-gray-100 bg-white rounded-b-[24px]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving || serviceType !== "opticals"}
            onClick={handleSaveAndPrint}
            className="flex items-center justify-center gap-2 rounded-[27px] bg-[#4F46E5] px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 hover:opacity-90 transition-opacity"
            style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Printer size={16} />
            )}
            {isSaving ? "Saving..." : "Print Prescription"}
          </button>
        </div>

        {/* Snackbar */}
        {snackbar.open && (
          <div
            className={`fixed top-6 right-6 z-[10030] flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${snackbar.type === "error"
                ? "bg-red-50 border border-red-200 text-red-800"
                : "bg-green-50 border border-green-200 text-green-800"
              }`}
            style={{
              fontFamily: "DM Sans, sans-serif",
              fontSize: "14px",
              fontWeight: 500,
              maxWidth: "400px",
              minWidth: "280px",
            }}
          >
            <div
              className={`flex-shrink-0 ${snackbar.type === "error" ? "text-red-600" : "text-green-600"
                }`}
            >
              {snackbar.type === "error" ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </div>
            <span>{snackbar.message}</span>
          </div>
        )}

        {typeof document !== "undefined" && customerQuery.trim() && (showCustomerDropdown || isSearching) && customerDropdownPosition &&
          createPortal(
            <div
              ref={customerDropdownRef}
              className="fixed add-service-scrollbar bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-[10020]"
              style={{
                top: customerDropdownPosition.top,
                left: customerDropdownPosition.left,
                width: customerDropdownPosition.width,
              }}
            >
              {isSearching ? (
                <div className="px-6 py-3 text-[#94A3B8] text-sm">Searching...</div>
              ) : customerResults.length > 0 ? (
                customerResults.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="w-full px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] text-left transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                    onClick={() => handleCustomerSelect(c)}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-[#1E293B] font-semibold text-sm">
                        {c.customerName}
                      </span>
                      <div className="flex gap-2 text-xs text-[#64748B]">
                        <span>Code: {c.customerCode}</span>
                        {c.phoneNumber && (
                          <>
                            <span>•</span>
                            <span>{c.phoneNumber}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="px-6 py-3 text-[#94A3B8] text-sm">No customers found</div>
              )}
            </div>,
            document.body
          )}

        {typeof document !== "undefined" && showServiceDropdown && serviceDropdownPosition &&
          createPortal(
            <div
              ref={serviceDropdownRef}
              className="fixed add-service-scrollbar overflow-hidden rounded-[14px] border border-[rgba(148,163,184,0.3)] bg-white shadow-lg z-[10020]"
              style={{
                top: serviceDropdownPosition.top,
                left: serviceDropdownPosition.left,
                width: serviceDropdownPosition.width,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setServiceType("opticals");
                  setShowServiceDropdown(false);
                  setServiceDropdownPosition(null);
                }}
                className={`w-full px-6 py-3 text-left text-[16px] leading-[21px] transition-colors ${serviceType === "opticals" ? "bg-[rgba(79,70,229,0.08)] text-[#0F172A]" : "text-[#0F172A] hover:bg-[rgba(217,217,217,0.16)]"}`}
                style={{ fontFamily: "DM Sans" }}
              >
                Opticals
              </button>
            </div>,
            document.body
          )}

        <style jsx global>{`
          .add-service-scrollbar {
            scrollbar-width: thin;
            scrollbar-color: rgba(100, 116, 139, 0.45) transparent;
          }

          .add-service-scrollbar::-webkit-scrollbar {
            width: 8px;
          }

          .add-service-scrollbar::-webkit-scrollbar-track {
            background: transparent;
            margin: 10px 0;
            border-radius: 999px;
          }

          .add-service-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(100, 116, 139, 0.35);
            border-radius: 999px;
            border: 2px solid transparent;
            background-clip: padding-box;
          }

          .add-service-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(100, 116, 139, 0.5);
            background-clip: padding-box;
          }

          .add-service-scrollbar::-webkit-scrollbar-button {
            display: none;
            width: 0;
            height: 0;
          }

          .add-service-scrollbar::-webkit-scrollbar-corner {
            background: transparent;
          }
        `}</style>
      </div>
    </div>
  );
};
