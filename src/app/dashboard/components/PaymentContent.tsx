"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  getCustomers,
  createCustomer,
  Customer,
} from "../customers/services/customerApi";
import {
  fetchVendors,
  createVendor,
  VendorApiItem,
} from "../vendors/services/vendorApi";
import { Link, Trash2, Search } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";
import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";
const getApiUrl = (path: string) => `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;

import { fetchSalesInvoices } from "../sale/invoice/services/salesInvoiceApi";

import type { SaleInvoiceApiResponse } from "../sale/new/services/saleInvoiceApi";
import {
  fetchPurchaseInvoices,
  PurchaseInvoiceApiResponse,
} from "../purchase/invoice/services/purchaseInvoiceApi";
import {
  createPaymentIn,
  createPaymentOut,
  updatePaymentIn,
  updatePaymentOut,
  PaymentInRecord,
} from "../customers/services/paymentApi";
import { useSettingsContext } from "../settings/context/SettingsContext";
import { CustomDateInput } from "@/components/CustomDateInput";

interface PaymentContentProps {
  type: "IN" | "OUT";
  onCancel?: () => void; // Used by both modal and page
  isModal?: boolean;
  initialData?: PaymentInRecord;
  viewMode?: boolean;
  paymentId?: string;
  onSave?: () => void;
}

export const PaymentContent: React.FC<PaymentContentProps> = ({
  type,
  onCancel,
  isModal = false,
  initialData,
  viewMode = false,
  paymentId,
  onSave,
}) => {
  const { isInitialized } = useAuthContext();
  const { paymentMethodSettings } = useSettingsContext();

  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatLocalTime = (date: Date): string => {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  };

  const toIsoFromLocalDateTime = (dateValue: string, timeValue: string): string => {
    if (!dateValue) {
      const now = new Date();
      const pad = (value: number) => String(value).padStart(2, "0");
      const tzOffsetMinutes = -now.getTimezoneOffset();
      const sign = tzOffsetMinutes >= 0 ? "+" : "-";
      const absOffset = Math.abs(tzOffsetMinutes);
      const offsetHours = Math.floor(absOffset / 60);
      const offsetMinutes = absOffset % 60;
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}${sign}${pad(offsetHours)}:${pad(offsetMinutes)}`;
    }
    const pad = (value: number) => String(value).padStart(2, "0");
    const safeTime = timeValue?.trim() ? timeValue : "00:00:00";
    const parsed = new Date(`${dateValue}T${safeTime}`);
    if (Number.isNaN(parsed.getTime())) {
      const now = new Date();
      const tzOffsetMinutes = -now.getTimezoneOffset();
      const sign = tzOffsetMinutes >= 0 ? "+" : "-";
      const absOffset = Math.abs(tzOffsetMinutes);
      const offsetHours = Math.floor(absOffset / 60);
      const offsetMinutes = absOffset % 60;
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}${sign}${pad(offsetHours)}:${pad(offsetMinutes)}`;
    }
    const tzOffsetMinutes = -parsed.getTimezoneOffset();
    const sign = tzOffsetMinutes >= 0 ? "+" : "-";
    const absOffset = Math.abs(tzOffsetMinutes);
    const offsetHours = Math.floor(absOffset / 60);
    const offsetMinutes = absOffset % 60;

    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}:${pad(parsed.getSeconds())}${sign}${pad(offsetHours)}:${pad(offsetMinutes)}`;
  };

  const formatDisplayDate = (dateValue: string): string => {
    if (!dateValue) return "—";
    const parts = dateValue.split("-").map(Number);
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return dateValue;
    const [year, month, day] = parts;
    const localDate = new Date(year, month - 1, day);
    if (Number.isNaN(localDate.getTime())) return dateValue;
    return localDate.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatDisplayTime = (timeValue: string): string => {
    if (!timeValue) return "—";
    const match = timeValue.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!match) return timeValue;
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const seconds = match[3] || "00";
    const suffix = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${hours.toString().padStart(2, "0")}:${minutes}:${seconds} ${suffix}`;
  };

  const nowOnLoad = new Date();

  // Accounts for the Accounts dropdown (fetched on page load)
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState("");
  const [depositAccountCode, setDepositAccountCode] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [depositSearch, setDepositSearch] = useState("");
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showDepositDropdown, setShowDepositDropdown] = useState(false);

  // Refs for click-outside detection
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const depositDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target as Node)
      ) {
        setShowAccountDropdown(false);
      }
      if (
        depositDropdownRef.current &&
        !depositDropdownRef.current.contains(event.target as Node)
      ) {
        setShowDepositDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch accounts list + account-mapping on page load (wait for auth to be ready)
  useEffect(() => {
    if (!isInitialized) return;
    const fetchAccountsAndMapping = async () => {
      try {
        // Fetch accounts list
        const accountsRes = await authenticatedFetch(
          getApiUrl("accounting/accounts"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (accountsRes.ok) {
          const data = await accountsRes.json();
          const mapped = (Array.isArray(data) ? data : []).map(
            (a: { id: string; code: string; name: string }) => ({
              id: a.id,
              code: a.code,
              name: a.name,
            })
          );
          setAccounts(mapped);
        }
      } catch (err) {
        console.error("Error fetching accounts:", err);
      }

      try {
        // Fetch account-mapping to pre-select dropdowns
        const mappingRes = await authenticatedFetch(
          getApiUrl("accounting/account-mapping"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (mappingRes.ok) {
          const mapping = await mappingRes.json();
          const accountKey = type === "IN" ? "accountsReceivable" : "accountsPayable";
          if (mapping[accountKey]) {
            setSelectedAccountCode(mapping[accountKey]);
          }
          if (mapping.cashAccount) {
            setDepositAccountCode(mapping.cashAccount);
          }
        }
      } catch (err) {
        console.error("Error fetching account-mapping:", err);
      }
    };
    fetchAccountsAndMapping();
  }, [isInitialized, type]);

  // Handler: Accounts dropdown (accountsReceivable)
  const handleAccountSelect = async (accountCode: string) => {
    setSelectedAccountCode(accountCode);
    setShowAccountDropdown(false);
    try {
      const mappingKey = type === "IN" ? "accountsReceivable" : "accountsPayable";
      await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ [mappingKey]: accountCode }),
        }
      );
    } catch (err) {
      console.error("Error updating account mapping:", err);
    }
  };

  // Handler: Deposit to dropdown (cashAccount)
  const handleDepositAccountSelect = async (accountCode: string) => {
    setDepositAccountCode(accountCode);
    setShowDepositDropdown(false);
    try {
      await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ cashAccount: accountCode }),
        }
      );
    } catch (err) {
      console.error("Error updating deposit mapping:", err);
    }
  };

  const filteredAccounts = accounts.filter(
    (a) =>
      a.name.toLowerCase().includes(accountSearch.toLowerCase()) ||
      a.code.toLowerCase().includes(accountSearch.toLowerCase())
  );

  const filteredDepositAccounts = accounts.filter(
    (a) =>
      a.name.toLowerCase().includes(depositSearch.toLowerCase()) ||
      a.code.toLowerCase().includes(depositSearch.toLowerCase())
  );

  // Build payment methods list based on settings
  const paymentMethods = useMemo(() => {
    const methods: string[] = [];

    if (paymentMethodSettings?.paymentMethodEnableCash !== false) {
      methods.push("Cash");
    }
    if (paymentMethodSettings?.paymentMethodEnableUPI !== false) {
      methods.push("UPI");
    }
    if (paymentMethodSettings?.paymentMethodEnableCard !== false) {
      methods.push("Card");
    }
    if (paymentMethodSettings?.paymentMethodEnableCheque !== false) {
      methods.push("Cheque");
    }
    if (paymentMethodSettings?.paymentMethodEnableBNPL !== false) {
      methods.push("BNPL");
    }

    // Add custom methods (keep original case for display)
    if (
      paymentMethodSettings?.paymentMethodCustomMethods &&
      paymentMethodSettings.paymentMethodCustomMethods.length > 0
    ) {
      paymentMethodSettings.paymentMethodCustomMethods.forEach(
        (customMethod) => {
          if (!methods.includes(customMethod)) {
            methods.push(customMethod);
          }
        }
      );
    }

    // If no settings, use defaults
    if (methods.length === 0) {
      methods.push("UPI", "Card", "Cash", "Cheque", "BNPL");
    }

    return methods;
  }, [paymentMethodSettings]);

  const [formData, setFormData] = useState({
    partyId: "",
    partyName: "",
    paymentMethod: paymentMethods[0] || "UPI",
    senderName: "",
    senderMobile: "",
    description: "",
    amountReceived: "",
    discount: "",
    adjustment: "",
    transactionId: "",
    chequeDate: "",
    chequeRefNo: "",
    upiId: "",
  });

  const [paymentType, setPaymentType] = useState<"IN" | "OUT">(type);
  const [paymentDate, setPaymentDate] = useState<string>(formatLocalDate(nowOnLoad));
  const [paymentTime, setPaymentTime] = useState<string>(formatLocalTime(nowOnLoad));
  const [hasManualPaymentDateTime, setHasManualPaymentDateTime] = useState(false);
  const [isDateTimeOpen, setIsDateTimeOpen] = useState(false);
  const [partyType, setPartyType] = useState<"CUSTOMER" | "VENDOR">(
    type === "IN" ? "CUSTOMER" : "VENDOR"
  );
  const [searchResults, setSearchResults] = useState<
    (Customer | VendorApiItem)[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showInvoiceSelection, setShowInvoiceSelection] = useState(false);

  const [invoices, setInvoices] = useState<
    (SaleInvoiceApiResponse | PurchaseInvoiceApiResponse)[]
  >([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [linkedInvoice, setInvoice] = useState<{
    id: string;
    number: string;
    amount: number;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Snackbar State
  const [snackbar, setSnackbar] = useState({
    show: false,
    message: "",
    type: "error" as "error" | "success",
  });

  // Determine if fields should be disabled
  const fieldsDisabled = viewMode && !editMode;

  const showSnackbar = (
    message: string,
    type: "error" | "success" = "error"
  ) => {
    setSnackbar({
      show: true,
      message,
      type,
    });

    // Auto-hide after 3 seconds
    setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dateTimeBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hasManualPaymentDateTime) {
      return;
    }

    const updateLiveDateTime = () => {
      const now = new Date();
      setPaymentDate(formatLocalDate(now));
      setPaymentTime(formatLocalTime(now));
    };

    updateLiveDateTime();
    const intervalId = setInterval(updateLiveDateTime, 1000);
    return () => clearInterval(intervalId);
  }, [hasManualPaymentDateTime]);

  // Initialize form data from initialData (for view mode)
  useEffect(() => {
    if (initialData && paymentMethods.length > 0) {
      // Convert payment method from API format to display format
      let paymentMethod = "Cash"; // default

      if (initialData.paymentMethod) {
        const apiMethod = initialData.paymentMethod.toLowerCase();
        // Map common API formats to display formats
        const methodMap: Record<string, string> = {
          cash: "Cash",
          upi: "UPI",
          card: "Card",
          check: "Cheque",
          cheque: "Cheque",
          bnpl: "BNPL",
        };

        paymentMethod =
          methodMap[apiMethod] ||
          initialData.paymentMethod.charAt(0).toUpperCase() +
            initialData.paymentMethod.slice(1).toLowerCase();
      }

      // Ensure the payment method exists in the available methods, otherwise use first available
      const displayPaymentMethod = paymentMethods.includes(paymentMethod)
        ? paymentMethod
        : paymentMethods[0] || "Cash";

      // Get customer/vendor code instead of UUID (supporting multiple API shapes)
      const paymentData = initialData as PaymentInRecord & {
        customerCode?: string;
        vendorCode?: string;
        partyCode?: string;
        resolvedPartyCode?: string;
      };

      const partyCode =
        paymentData.customer?.customerCode ||
        paymentData.vendor?.vendorCode ||
        paymentData.customerCode ||
        paymentData.vendorCode ||
        paymentData.resolvedPartyCode ||
        paymentData.partyCode ||
        "";

      setFormData({
        partyId: partyCode,
        partyName:
          initialData.customerName ||
          initialData.vendorName ||
          initialData.customer?.customerName ||
          initialData.vendor?.vendorName ||
          "",
        paymentMethod: displayPaymentMethod,
        senderName: initialData.receiverName || initialData.givenBy || "",
        senderMobile:
          initialData.receiverPhone || initialData.givenByPhone || "",
        description: initialData.remarks || "",
        amountReceived: String(initialData.amount || 0),
        discount: String(initialData.discount || 0),
        adjustment: String(initialData.adjustment || 0),
        transactionId: initialData.transactionId || "",
        chequeDate: "",
        chequeRefNo: initialData.checkNumber || "",
        upiId: initialData.upiId || "",
      });

      if (initialData.customerId) {
        setSelectedPartyId(initialData.customerId);
        setPartyType("CUSTOMER");
      } else if (initialData.vendorId) {
        setSelectedPartyId(initialData.vendorId);
        setPartyType("VENDOR");
      }

      if (initialData.paymentDate || initialData.paymentTime) {
        const paymentDateTime = new Date(
          initialData.paymentTime || initialData.paymentDate
        );
        if (!Number.isNaN(paymentDateTime.getTime())) {
          setPaymentDate(formatLocalDate(paymentDateTime));
          setPaymentTime(formatLocalTime(paymentDateTime));
          setHasManualPaymentDateTime(true);
        }
      }

      if (initialData.salesInvoice) {
        setInvoice({
          id: initialData.salesInvoice.id,
          number: initialData.salesInvoice.invoiceNumber,
          amount: Number(initialData.salesInvoice.totalAmount || 0),
        });
      } else if (initialData.purchaseInvoice) {
        setInvoice({
          id: initialData.purchaseInvoice.id,
          number: initialData.purchaseInvoice.invoiceNumber,
          amount: Number(initialData.purchaseInvoice.totalAmount || 0),
        });
      }
    }
  }, [initialData, paymentMethods]);

  // Close suggestions and dateTime dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
      if (
        dateTimeBoxRef.current &&
        !dateTimeBoxRef.current.contains(event.target as Node)
      ) {
        setIsDateTimeOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = async (query: string) => {
    if (!query) {
      setSearchResults([]);
      setShowSuggestions(false);
      setHasSearched(false);
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        let results: (Customer | VendorApiItem)[] = [];
        if (partyType === "CUSTOMER") {
          const response = await getCustomers({ search: query });
          results = response.data;
        } else {
          const response = await fetchVendors(query);
          results = response.data;
        }
        setSearchResults(results);
        setShowSuggestions(true);
        setHasSearched(true);
      } catch (error) {
        console.error("Search failed:", error);
      }
    }, 500); // 500ms debounce
  };

  const handleSelectParty = (party: Customer | VendorApiItem) => {
    let partyId = "";
    let partyName = "";
    let mobile = "";

    if ("customerCode" in party) {
      // It's a Customer
      partyId = party.customerCode || party.id;
      partyName = party.customerName;
      mobile = party.phoneNumber;
    } else {
      // It's a VendorApiItem
      partyId = (party as VendorApiItem).vendorCode || party.id;
      partyName = (party as VendorApiItem).vendorName;
      mobile = (party as VendorApiItem).contactNumber;
    }

    setFormData((prev) => ({
      ...prev,
      partyId,
      partyName,
      senderName: partyName,
      senderMobile: mobile || "",
    }));
    setSelectedPartyId(party.id);
    setShowSuggestions(false);
  };

  // Update state if prop changes
  React.useEffect(() => {
    setPaymentType(type);
    setPartyType(type === "IN" ? "CUSTOMER" : "VENDOR");
  }, [type]);

  const calculateGrandTotal = () => {
    const amount = parseFloat(formData.amountReceived) || 0;
    const discount = parseFloat(formData.discount) || 0;
    const adjustment = parseFloat(formData.adjustment) || 0;
    return (amount - discount + adjustment).toFixed(2);
  };

  const isPaymentIn = paymentType === "IN";
  const nameLabel = isPaymentIn ? "Sender Name" : "Receiver Name";
  const mobileLabel = isPaymentIn ? "Sender Mobile" : "Receiver Mobile";
  const amountLabel = isPaymentIn ? "Amount Received" : "Amount Paid";

  const handleSavePayment = async () => {
    console.log('Save Details button clicked');
    try {
      setIsSaving(true);

      // Validation
      if (!selectedPartyId) {
        showSnackbar("Please select a party first", "error");
        setIsSaving(false);
        return;
      }

      if (
        !formData.amountReceived ||
        parseFloat(formData.amountReceived) <= 0
      ) {
        showSnackbar("Please enter a valid amount", "error");
        setIsSaving(false);
        return;
      }

      // Calculate final amount
      const amount = parseFloat(formData.amountReceived) || 0;
      const discount = parseFloat(formData.discount) || 0;
      const adjustment = parseFloat(formData.adjustment) || 0;
      const finalAmount = amount - discount + adjustment;

      if (finalAmount <= 0) {
        showSnackbar("Final amount must be greater than zero", "error");
        setIsSaving(false);
        return;
      }

      // Prepare payment data
      const now = new Date();
      const effectiveDate = hasManualPaymentDateTime ? paymentDate : formatLocalDate(now);
      const effectiveTime = hasManualPaymentDateTime ? paymentTime : formatLocalTime(now);
      const effectivePaymentTimeIso = toIsoFromLocalDateTime(effectiveDate, effectiveTime);

      // Map payment method to API format (cheque -> check)
      const mapPaymentMethod = (
        method: string
      ): "upi" | "card" | "cash" | "check" => {
        const lower = method.toLowerCase();
        if (lower === "cheque") return "check";
        return lower as "upi" | "card" | "cash" | "check";
      };

      if (paymentType === "IN") {
        const paymentData = partyType === "CUSTOMER"
          ? {
            amount: finalAmount,
            paymentMethod: mapPaymentMethod(formData.paymentMethod),
            paymentDate: effectiveDate,
            paymentTime: effectivePaymentTimeIso,
            customerId: selectedPartyId,
            ...(linkedInvoice?.id ? { salesInvoiceId: linkedInvoice.id } : {}),
            customerName: formData.partyName,
            customerPhone: formData.senderMobile,
            receiverName: formData.senderName,
            receiverPhone: formData.senderMobile,
            givenBy: formData.senderName,
            givenByPhone: formData.senderMobile,
            remarks: formData.description,
            ...(formData.paymentMethod === "UPI" && {
              transactionId: formData.transactionId,
              upiId: formData.transactionId, // Same as transaction ID
            }),
            ...(formData.paymentMethod === "Card" && {
              transactionId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Cheque" && {
              checkNumber: formData.chequeRefNo,
            }),
          }
          : {
            amount: finalAmount,
            paymentMethod: mapPaymentMethod(formData.paymentMethod),
            paymentDate: effectiveDate,
            paymentTime: effectivePaymentTimeIso,
            vendorId: selectedPartyId,
            receiverName: formData.senderName,
            receiverPhone: formData.senderMobile,
            givenBy: formData.senderName,
            givenByPhone: formData.senderMobile,
            remarks: formData.description,
            ...(formData.paymentMethod === "UPI" && {
              transactionId: formData.transactionId,
              upiId: formData.transactionId, // Same as transaction ID
            }),
            ...(formData.paymentMethod === "Card" && {
              transactionId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Cheque" && {
              checkNumber: formData.chequeRefNo,
            }),
          };

        console.log("Saving payment-in:", paymentData);
        let response;
        if (editMode && paymentId) {
          response = await updatePaymentIn(paymentId, paymentData);
          console.log("Payment-in updated successfully:", response);
        } else {
          response = await createPaymentIn(paymentData);
          console.log("Payment-in saved successfully:", response);
        }
      } else {
        const paymentData = partyType === "CUSTOMER"
          ? {
            amount: finalAmount,
            paymentMethod: mapPaymentMethod(formData.paymentMethod),
            paymentDate: effectiveDate,
            paymentTime: effectivePaymentTimeIso,
            customerId: selectedPartyId,
            customerName: formData.partyName,
            customerPhone: formData.senderMobile,
            receiverName: formData.senderName,
            receiverPhone: formData.senderMobile,
            givenBy: formData.senderName,
            givenByPhone: formData.senderMobile,
            remarks: formData.description,
            ...(formData.paymentMethod === "UPI" && {
              transactionId: formData.transactionId,
              upiId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Card" && {
              transactionId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Cheque" && {
              checkNumber: formData.chequeRefNo,
            }),
          }
          : {
            amount: finalAmount,
            paymentMethod: mapPaymentMethod(formData.paymentMethod),
            paymentDate: effectiveDate,
            paymentTime: effectivePaymentTimeIso,
            vendorId: selectedPartyId,
            ...(linkedInvoice?.id ? { purchaseInvoiceId: linkedInvoice.id } : {}),
            vendorName: formData.partyName,
            vendorPhone: formData.senderMobile,
            partyName: formData.partyName,
            partyPhone: formData.senderMobile,
            receiverName: formData.senderName,
            receiverPhone: formData.senderMobile,
            givenBy: formData.senderName,
            givenByPhone: formData.senderMobile,
            remarks: formData.description,
            ...(formData.paymentMethod === "UPI" && {
              transactionId: formData.transactionId,
              upiId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Card" && {
              transactionId: formData.transactionId,
            }),
            ...(formData.paymentMethod === "Cheque" && {
              checkNumber: formData.chequeRefNo,
            }),
          };

        console.log("Saving payment-out:", paymentData);
        let response;
        if (editMode && paymentId) {
          response = await updatePaymentOut(paymentId, paymentData);
          console.log("Payment Out updated successfully:", response);
        } else {
          response = await createPaymentOut(paymentData);
          console.log("Payment Out creation response:", response);
        }
        showSnackbar("Payment saved successfully!", "success");
        setTimeout(() => {
          if (editMode && onSave) {
            onSave();
            setEditMode(false);
          } else {
            setFormData({
              partyId: "",
              partyName: "",
              paymentMethod: "UPI",
              senderName: "",
              senderMobile: "",
              description: "",
              amountReceived: "",
              discount: "",
              adjustment: "",
              transactionId: "",
              chequeDate: "",
              chequeRefNo: "",
              upiId: "",
            });
            setSelectedPartyId(null);
            setInvoice(null);
            setSearchResults([]);
            setHasSearched(false);
            const resetNow = new Date();
            setPaymentDate(formatLocalDate(resetNow));
            setPaymentTime(formatLocalTime(resetNow));
            setHasManualPaymentDateTime(false);
          }
          setIsSaving(false);
        }, 1500);
        return;
      }

      showSnackbar("Payment saved successfully!", "success");

      // Reset form after successful save or call onSave callback
      setTimeout(() => {
        if (editMode && onSave) {
          onSave();
          setEditMode(false);
        } else {
          // Reset all form data for create mode
          setFormData({
            partyId: "",
            partyName: "",
            paymentMethod: "UPI",
            senderName: "",
            senderMobile: "",
            description: "",
            amountReceived: "",
            discount: "",
            adjustment: "",
            transactionId: "",
            chequeDate: "",
            chequeRefNo: "",
            upiId: "",
          });
          setSelectedPartyId(null);
          setInvoice(null);
          setSearchResults([]);
          setHasSearched(false);
          const resetNow = new Date();
          setPaymentDate(formatLocalDate(resetNow));
          setPaymentTime(formatLocalTime(resetNow));
          setHasManualPaymentDateTime(false);
        }
        setIsSaving(false);
      }, 1500);
    } catch (error) {
      console.error("Error saving payment:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to save payment";
      showSnackbar(errorMessage, "error");
      setIsSaving(false);
    }
  };

  const handleLinkPaymentClick = async () => {
    if (!selectedPartyId) {
      // Validate that a party has been properly selected (by UUID)
      showSnackbar("Please select a party first", "error");
      return;
    }

    // Only implemented for Customers for now
    if (paymentType === "IN") {
      try {
        setLoadingInvoices(true);

        // Ensure we have a valid UUID. If the user typed manually or selected a code,
        // we heavily rely on the handleSelectParty logic to have stored the UUID.
        // If formData.partyId is present but selectedPartyId is null, it means manual entry or mismatch.
        // For now, if we don't have selectedPartyId, we could try to search or just use formData.partyId
        // IF it happens to be a UUID (unlikely for "12345").
        // But the robust fix is using the stored ID.

        const targetId = selectedPartyId; // Use the stored UUID

        const response = await fetchSalesInvoices({
          customerId: targetId,
          status: "confirmed",
          paymentStatus: "unpaid",
        });

        setInvoices(response.data);
        setShowInvoiceSelection(true);
      } catch (error) {
        console.error("Failed to fetch invoices:", error);
        alert("Failed to fetch invoices. Please try again.");
      } finally {
        setLoadingInvoices(false);
      }
    } else if (paymentType === "OUT") {
      try {
        setLoadingInvoices(true);
        const targetId = selectedPartyId || formData.partyId;

        const response = await fetchPurchaseInvoices({
          vendorId: targetId,
          status: "confirmed",
          paymentStatus: "unpaid",
        });

        // The purchase invoice API returns PurchaseInvoiceApiResponseWithPagination
        // which has a 'data' property that is PurchaseInvoiceApiResponse[] or checks for array.
        // Assuming the structure matches our improved fetchSalesInvoices or similar.
        // Let's check fetchPurchaseInvoices return type. It returns PurchaseInvoiceApiResponseWithPagination
        // or just data array if not paginated? The file I viewed had mixed return types logic.
        // But the interface says { data: PurchaseInvoiceApiResponse[], pagination: ... }
        // Let's assume response.data is the array.

        // Wait, fetchPurchaseInvoices in the viewed file handles both but returns data | { data: ... } logic?
        // Let's look at line 265 of purchaseInvoiceApi.ts. It returns `data`.
        // And `data` comes from response.json().
        // If data is array (line 251), it returns { data, pagination }.
        // If data is paginated object, it returns data.
        // So response.data should be the array.

        setInvoices(Array.isArray(response.data) ? response.data : []);
        setShowInvoiceSelection(true);
      } catch (error) {
        console.error("Failed to fetch vendor invoices:", error);
        alert("Failed to fetch invoices. Please try again.");
      } finally {
        setLoadingInvoices(false);
      }
    }
  };

  return (
    <>
      <div
        className="bg-white relative"
        style={{
          width: "100%",
          maxWidth: "1180px",
          borderRadius: isModal ? "48px" : "20px",
          padding: "36px",
          border: "1px solid #E5E7EB",
        }}
      >
        <>
          {/* Header with Title */}
          {isModal && (
            <div className="flex justify-between items-start mb-8">
              <h2
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 700,
                  fontSize: "24px",
                  lineHeight: "24px",
                  letterSpacing: "-0.02em",
                  color: "#1E293B",
                }}
              >
                Payment - {type}
              </h2>
            </div>
          )}

          {/* Date & Time */}
          <div className="flex items-center mb-6" style={{ width: "520px" }}>
            <label
              style={{
                fontFamily: "DM Sans",
                fontWeight: 600,
                fontSize: "16px",
                lineHeight: "21px",
                color: "#1E293B",
                width: "101px",
              }}
            >
              Date & Time
            </label>
            <div className="flex-1 relative ml-[29px]" ref={dateTimeBoxRef}>
              <div
                className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center justify-between ${fieldsDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                onClick={() => {
                  if (!fieldsDisabled) {
                    setIsDateTimeOpen((prev) => !prev);
                  }
                }}
              >
                <span
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "21px",
                    color: "#64748B",
                  }}
                >
                  {formatDisplayDate(paymentDate)}
                </span>
                <div className="border-l border-[rgba(148,163,184,0.5)] w-0 h-10" />
                <span
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "21px",
                    color: "#64748B",
                  }}
                >
                  {formatDisplayTime(paymentTime)}
                </span>
              </div>

              {isDateTimeOpen && (
                <div className="absolute mt-2 right-0 w-full bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] p-4 z-10">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[#0F172A] font-medium text-sm">Select Date</span>
                      <CustomDateInput
                        value={paymentDate}
                        onChange={(e) => {
                          setPaymentDate(e.target.value);
                          setHasManualPaymentDateTime(true);
                        }}
                        className="bg-[rgba(217,217,217,0.16)] rounded-lg h-10 px-3 text-sm text-[#1E293B] outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#0F172A] font-medium text-sm">Select Time</span>
                      <input
                        type="time"
                        step={1}
                        value={paymentTime}
                        onChange={(e) => {
                          setPaymentTime(e.target.value);
                          setHasManualPaymentDateTime(true);
                        }}
                        className="bg-[rgba(217,217,217,0.16)] rounded-lg h-10 px-3 text-sm text-[#1E293B] outline-none"
                      />
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        className="px-4 py-2 rounded-lg bg-[#1E293B] text-white text-sm"
                        onClick={() => setIsDateTimeOpen(false)}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Customer / Vendor Toggle */}
          <div className="flex gap-3 mb-8">
            {[
              { label: "Customer", value: "CUSTOMER" },
              { label: "Vendor", value: "VENDOR" },
            ].map((option) => {
              const isActive = partyType === option.value;
              return (
                <button
                  key={option.value}
                  disabled={fieldsDisabled}
                  onClick={() => setPartyType(option.value as "CUSTOMER" | "VENDOR")}
                  style={
                    isActive
                      ? {
                        // Active State (Frame 313)
                        boxSizing: "border-box",
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "11px 16px",
                        gap: "10px",
                        width: "109px",
                        height: "43px",
                        background: "rgba(79, 70, 229, 0.7)",
                        border: "0.5px solid #4F46E5",
                        borderRadius: "12px",
                        fontFamily: "DM Sans",
                        fontStyle: "normal",
                        fontWeight: 600,
                        fontSize: "16px",
                        lineHeight: "21px",
                        color: "#F6F7FB",
                        cursor: fieldsDisabled ? "not-allowed" : "pointer",
                      }
                      : {
                        // Inactive State
                        padding: "10px 16px",
                        width: "109px",
                        height: "43px",
                        border: "1px solid rgba(79, 70, 229, 0.5)",
                        borderRadius: "12px",
                        background: "rgba(79, 70, 229, 0.05)",
                        color: "#4F46E5",
                        fontFamily: "DM Sans",
                        fontWeight: 600,
                        fontSize: "14px",
                        cursor: fieldsDisabled ? "not-allowed" : "pointer",
                      }
                  }
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Party and Party Name Row */}
          <div
            className="flex items-center gap-[60px] mb-6 relative"
            ref={wrapperRef}
          >
            <div className="flex items-center" style={{ width: "520px" }}>
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "101px",
                }}
              >
                Party
              </label>
              <div className="flex-1 relative ml-[29px]">
                <input
                  type="text"
                  placeholder="Enter Customer ID/ Vendor ID or Mobile No."
                  value={formData.partyId}
                  disabled={fieldsDisabled}
                  onChange={(e) => {
                    setFormData({ ...formData, partyId: e.target.value });
                    setSelectedPartyId(null); // Clear ID on manual edit to force re-selection or handle manual UUIDs
                    if (paymentType === "IN" || paymentType === "OUT")
                      handleSearch(e.target.value);
                  }}
                  onFocus={() => {
                    if (
                      (paymentType === "IN" || paymentType === "OUT") &&
                      formData.partyId
                    )
                      handleSearch(formData.partyId);
                  }}
                  className="outline-none placeholder:text-[#94A3B8] w-full"
                  style={{
                    height: "48px",
                    background: "rgba(217, 217, 217, 0.16)",
                    borderRadius: "14px",
                    padding: "12px 24px",
                    fontFamily: "DM Sans",
                    fontWeight: 400,
                    fontSize: "16px",
                    color: "#1E293B",
                    cursor: fieldsDisabled ? "not-allowed" : "text",
                  }}
                />
              </div>
            </div>

            <div className="flex items-center flex-1">
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "101px",
                }}
              >
                Party Name
              </label>
              <div className="flex-1 relative ml-[29px]">
                <input
                  type="text"
                  placeholder="Party Name"
                  value={formData.partyName}
                  disabled={fieldsDisabled}
                  onChange={(e) => {
                    setFormData({ ...formData, partyName: e.target.value });
                    if (paymentType === "IN" || paymentType === "OUT")
                      handleSearch(e.target.value);
                  }}
                  onFocus={() => {
                    if (
                      (paymentType === "IN" || paymentType === "OUT") &&
                      formData.partyName
                    )
                      handleSearch(formData.partyName);
                  }}
                  className="outline-none placeholder:text-[#94A3B8] w-full"
                  style={{
                    height: "48px",
                    background: "rgba(217, 217, 217, 0.16)",
                    borderRadius: "14px",
                    padding: "12px 24px",
                    fontFamily: "DM Sans",
                    fontWeight: 400,
                    fontSize: "16px",
                    color: "#1E293B",
                    cursor: fieldsDisabled ? "not-allowed" : "text",
                  }}
                />
              </div>
              {!fieldsDisabled && hasSearched && searchResults.length === 0 && (
                <button
                  onClick={async () => {
                    try {
                      setIsSaving(true);
                      if (partyType === "CUSTOMER") {
                        const newCustomer = await createCustomer({
                          customerCode: "CUST001",
                          customerName: formData.partyName || "John Doe",
                          phoneNumber: "+911234567890",
                          email: "john.doe@example.com",
                          address: "123 Main Street",
                          city: "Mumbai",
                          state: "Maharashtra",
                          country: "India",
                          pinCode: "400001",
                          categories: ["General", "Party wear"],
                          types: ["general", "local"],
                          openingBalanceAmount: 0,
                          openingBalanceType: "credit",
                          openingBalanceDate: "2024-01-01",
                          openingBalanceNote: "Previous year balance",
                          accountNumber: "1234567890",
                          bankName: "State Bank of India",
                          branch: "Mumbai Main Branch",
                          ifscCode: "SBIN0001234",
                          upiId: "john.doe@paytm",
                          accountPhoneNumber: "+911234567890",
                          isActive: true,
                        });

                        handleSelectParty(newCustomer);
                        setFormData((prev) => ({ ...prev, senderMobile: "" }));
                        showSnackbar(
                          "Customer created successfully",
                          "success"
                        );
                      } else {
                        const uid = Math.floor(1000 + Math.random() * 9000);
                        const newVendor = await createVendor({
                          vendorCode: `VEND${uid}`,
                          vendorName:
                            formData.partyName || "ABC Textiles Pvt Ltd",
                          contactNumber: "+919876543210",
                          email: "contact@abctextiles.com",
                          gstin: "33ABCDE1234F1Z5",
                          tradeName: "ABC Fabrics",
                          address: "123 Textile Street, Industrial Area",
                          buildingNumber: "B-15",
                          place: "Industrial Area",
                          street: "Textile Street",
                          city: "Chennai",
                          state: "Tamil Nadu",
                          country: "India",
                          pinCode: "600001",
                          contactPerson1Name: "John Doe",
                          contactPerson1Phone: "+919876543211",
                          contactPerson2Name: "Jane Smith",
                          contactPerson2Phone: "+919876543212",
                          contactPerson3Name: "Mike Johnson",
                          contactPerson3Phone: "+919876543213",
                          departments: ["G", "DG", "GD"],
                          categories: ["Party wear", "Silk wear", "General"],
                          types: ["general", "local", "type1"],
                          openingBalanceAmount: 50000,
                          openingBalanceType: "credit",
                          openingBalanceDate: "2024-01-01T00:00:00.000Z",
                          openingBalanceNote:
                            "Initial balance from previous system",
                          agentName: "Sales Agent Name",
                          agentPhone1: "+919876543214",
                          agentPhone2: "+919876543215",
                          area: "North Chennai",
                          accountNumber: "1234567890",
                          bankName: "State Bank of India",
                          branch: "Chennai Main Branch",
                          ifscCode: "SBIN0001234",
                          upiId: "abc@paytm",
                          accountPhoneNumber: "+919876543216",
                          isActive: true,
                        });

                        handleSelectParty(newVendor);
                        setFormData((prev) => ({ ...prev, senderMobile: "" }));
                        showSnackbar("Vendor created successfully", "success");
                      }
                      setHasSearched(false);
                    } catch (error) {
                      console.error("Failed to create customer:", error);
                      showSnackbar(
                        error instanceof Error
                          ? error.message
                          : "Failed to create customer",
                        "error"
                      );
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  disabled={isSaving}
                  style={{
                    padding: "10px 32px",
                    height: "48px",
                    background: "#4F46E5",
                    borderRadius: "27px",
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "20px",
                    color: "#F6F7FB",
                    border: "none",
                    cursor: "pointer",
                    marginLeft: "20px",
                    opacity: isSaving ? 0.7 : 1,
                  }}
                >
                  {isSaving ? "Adding..." : "Add"}
                </button>
              )}
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && searchResults.length > 0 && (
              <div
                className="absolute z-10 bg-white shadow-lg rounded-xl border border-gray-100 max-h-[300px] overflow-auto"
                style={{
                  top: "60px",
                  left: "130px", // Align with input start roughly
                  right: "180px", // Space for Add button
                }}
              >
                {searchResults.map((result) => {
                  const isCustomer = "customerCode" in result;
                  const name = isCustomer
                    ? (result as Customer).customerName
                    : (result as VendorApiItem).vendorName;
                  const mobile = isCustomer
                    ? (result as Customer).phoneNumber
                    : (result as VendorApiItem).contactNumber;
                  const code = isCustomer
                    ? (result as Customer).customerCode
                    : (result as VendorApiItem).vendorCode;

                  return (
                    <div
                      key={result.id}
                      onClick={() => handleSelectParty(result)}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0 flex justify-between items-center"
                    >
                      <div>
                        <p
                          className="font-medium text-[#1E293B]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {name}
                        </p>
                        <p
                          className="text-sm text-[#94A3B8]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {mobile}
                        </p>
                      </div>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                        {code}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Accounts Dropdown (Dynamic) */}
          <div className="flex items-center gap-[60px] mb-6 relative">
            <div className="flex items-center" style={{ width: "520px" }}>
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "101px",
                }}
              >
                Accounts
              </label>
                <div className="flex-1 relative ml-[29px]" ref={accountDropdownRef}>
                  <button
                    type="button"
                    disabled={fieldsDisabled}
                    onClick={() => !fieldsDisabled && setShowAccountDropdown(!showAccountDropdown)}
                    className="flex w-full items-center justify-between"
                    style={{
                      height: "46px",
                      background: "rgba(217, 217, 217, 0.16)",
                      borderRadius: "12px",
                      padding: "0 16px",
                      fontFamily: "DM Sans",
                      fontWeight: 600,
                      fontSize: "16px",
                      color: "#1E293B",
                      border: "none",
                      cursor: fieldsDisabled ? "not-allowed" : "pointer",
                      opacity: fieldsDisabled ? 0.6 : 1,
                    }}
                  >
                    <span className="truncate">
                      {accounts.find((a) => a.code === selectedAccountCode)
                        ? `${accounts.find((a) => a.code === selectedAccountCode)?.code} - ${
                            accounts.find((a) => a.code === selectedAccountCode)?.name
                          }`
                        : accounts.length > 0
                        ? "Select account"
                        : "Loading accounts..."}
                    </span>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="text-[#64748B] flex-shrink-0"
                      style={{
                        transform: showAccountDropdown ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                      }}
                    >
                      <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </button>

                  {showAccountDropdown && (
                    <div
                      className="absolute left-0 right-0 z-50 mt-2 flex flex-col bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden"
                      style={{ top: "100%" }}
                    >
                      <div className="p-3 border-b border-[rgba(148,163,184,0.15)]">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            autoFocus
                            type="text"
                            placeholder="Search accounts..."
                            value={accountSearch}
                            onChange={(e) => setAccountSearch(e.target.value)}
                            className="w-full bg-[#F5F5F5] rounded-lg pl-10 pr-4 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                          />
                        </div>
                      </div>
                      <div className="max-h-[200px] overflow-y-auto">
                        {filteredAccounts.length > 0 ? (
                          filteredAccounts.map((account) => (
                            <div
                              key={account.id}
                              className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                                selectedAccountCode === account.code
                                  ? "bg-[rgba(79,70,229,0.05)] text-red-600 font-medium"
                                  : "text-[#1E293B] hover:bg-[rgba(217,217,217,0.16)]"
                              }`}
                              onClick={() => handleAccountSelect(account.code)}
                            >
                              <span className="text-sm">
                                {account.code} - {account.name}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="px-4 py-4 text-center text-sm text-[#94A3B8]">No accounts found</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
            </div>
          </div>

          {/* Payment Method and Conditional Fields Row */}
          <div className="flex gap-[60px]" style={{ marginBottom: "24px" }}>
            {/* Payment Method */}
            <div
              style={{
                width: "520px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#0F172A",
                  height: "27px",
                }}
              >
                Payment Method
              </label>
              <div className="flex gap-3">
                {paymentMethods.map((method) => {
                  const isActive = formData.paymentMethod === method;
                  return (
                    <button
                      key={method}
                      disabled={fieldsDisabled}
                      onClick={() =>
                        setFormData({ ...formData, paymentMethod: method })
                      }
                      style={
                        isActive
                          ? {
                            // Active State (Frame 313)
                            boxSizing: "border-box",
                            display: "flex",
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "11px 16px",
                            gap: "10px",
                            width: "109px",
                            height: "43px",
                            background: "rgba(79, 70, 229, 0.7)",
                            border: "0.5px solid #4F46E5",
                            borderRadius: "12px",
                            fontFamily: "DM Sans",
                            fontStyle: "normal",
                            fontWeight: 600,
                            fontSize: "16px",
                            lineHeight: "21px",
                            color: "#F6F7FB",
                            cursor: fieldsDisabled ? "not-allowed" : "pointer",
                          }
                          : {
                            // Inactive State (Keeping similar to previous but matching dimensions)
                            padding: "10px 16px",
                            width: "109px", // Match width for consistency
                            height: "43px",
                            border: "1px solid rgba(79, 70, 229, 0.5)",
                            borderRadius: "12px",
                            background: "rgba(79, 70, 229, 0.05)",
                            color: "#4F46E5",
                            fontFamily: "DM Sans",
                            fontWeight: 600,
                            fontSize: "14px",
                            cursor: fieldsDisabled ? "not-allowed" : "pointer",
                          }
                      }
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional Fields */}
            <div className="flex-1">
              {formData.paymentMethod === "UPI" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <label
                    style={{
                      fontFamily: "DM Sans",
                      fontWeight: 600,
                      fontSize: "14px",
                      lineHeight: "20px",
                      color: "#1E293B",
                    }}
                  >
                    Transaction ID
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Transaction Reference Number"
                    value={formData.transactionId}
                    disabled={fieldsDisabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        transactionId: e.target.value,
                      })
                    }
                    className="outline-none placeholder:text-[#94A3B8] w-full"
                    style={{
                      height: "48px",
                      background: "#F5F5F5",
                      borderRadius: "8px",
                      padding: "0 16px",
                      fontFamily: "DM Sans",
                      fontWeight: 400,
                      fontSize: "14px",
                      color: "#1E293B",
                      cursor: fieldsDisabled ? "not-allowed" : "text",
                    }}
                  />
                </div>
              )}

              {formData.paymentMethod === "Card" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <label
                    style={{
                      fontFamily: "DM Sans",
                      fontWeight: 600,
                      fontSize: "14px",
                      lineHeight: "20px",
                      color: "#1E293B",
                    }}
                  >
                    Transaction ID
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Transaction Reference Number"
                    value={formData.transactionId}
                    disabled={fieldsDisabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        transactionId: e.target.value,
                      })
                    }
                    className="outline-none placeholder:text-[#94A3B8] w-full"
                    style={{
                      height: "48px",
                      background: "#F5F5F5",
                      borderRadius: "8px",
                      padding: "0 16px",
                      fontFamily: "DM Sans",
                      fontWeight: 400,
                      fontSize: "14px",
                      color: "#1E293B",
                      cursor: fieldsDisabled ? "not-allowed" : "text",
                    }}
                  />
                </div>
              )}

              {formData.paymentMethod === "Cheque" && (
                <div className="flex gap-4">
                  <div
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <label
                      style={{
                        fontFamily: "DM Sans",
                        fontWeight: 600,
                        fontSize: "14px",
                        lineHeight: "20px",
                        color: "#1E293B",
                      }}
                    >
                      Cheque Date
                    </label>
                    <CustomDateInput
                      value={formData.chequeDate}
                      disabled={fieldsDisabled}
                      onChange={(e) =>
                        setFormData({ ...formData, chequeDate: e.target.value })
                      }
                      className="outline-none w-full"
                      style={{
                        height: "44px",
                        background: "#F5F5F5",
                        borderRadius: "8px",
                        padding: "0 16px",
                        fontFamily: "DM Sans",
                        fontWeight: 400,
                        fontSize: "14px",
                        color: "#1E293B",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      flex: 1.1,
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <label
                      style={{
                        fontFamily: "DM Sans",
                        fontWeight: 600,
                        fontSize: "14px",
                        lineHeight: "20px",
                        color: "#1E293B",
                      }}
                    >
                      Cheque Ref No.
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Cheque Reference Number"
                      value={formData.chequeRefNo}
                      disabled={fieldsDisabled}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          chequeRefNo: e.target.value,
                        })
                      }
                      className="outline-none placeholder:text-[#94A3B8] w-full"
                      style={{
                        height: "44px",
                        background: "#F5F5F5",
                        borderRadius: "8px",
                        padding: "0 16px",
                        fontFamily: "DM Sans",
                        fontWeight: 400,
                        fontSize: "14px",
                        color: "#1E293B",
                        cursor: fieldsDisabled ? "not-allowed" : "text",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Name and Mobile Row */}
          <div className="flex items-center gap-[60px] mb-6">
            <div className="flex items-center" style={{ width: "520px" }}>
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "101px",
                  whiteSpace: "nowrap",
                }}
              >
                {nameLabel}
              </label>
              <input
                type="text"
                placeholder="Enter sender name"
                value={formData.senderName}
                disabled={fieldsDisabled}
                onChange={(e) =>
                  setFormData({ ...formData, senderName: e.target.value })
                }
                className="outline-none placeholder:text-[#94A3B8] flex-1"
                style={{
                  height: "48px",
                  background: "rgba(217, 217, 217, 0.16)",
                  borderRadius: "14px",
                  padding: "12px 24px",
                  fontFamily: "DM Sans",
                  fontWeight: 400,
                  fontSize: "16px",
                  color: "#1E293B",
                  marginLeft: "29px",
                  cursor: fieldsDisabled ? "not-allowed" : "text",
                }}
              />
            </div>
            <div className="flex items-center flex-1">
              <label
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "118px",
                  whiteSpace: "nowrap",
                }}
              >
                {mobileLabel}
              </label>
              <input
                type="text"
                placeholder="Enter Sender Mobile No."
                value={formData.senderMobile}
                disabled={fieldsDisabled}
                onChange={(e) =>
                  setFormData({ ...formData, senderMobile: e.target.value })
                }
                className="outline-none placeholder:text-[#94A3B8] flex-1"
                style={{
                  height: "48px",
                  background: "rgba(217, 217, 217, 0.16)",
                  borderRadius: "14px",
                  padding: "12px 24px",
                  fontFamily: "DM Sans",
                  fontWeight: 400,
                  fontSize: "16px",
                  color: "#1E293B",
                  marginLeft: "12px",
                  cursor: fieldsDisabled ? "not-allowed" : "text",
                }}
              />
            </div>
          </div>

          {/* Description and Amount Section */}
          <div className="flex mb-6 gap-[60px] items-start">
            <div className="flex flex-col gap-6" style={{ width: "520px" }}>
              {/* Description */}
              <div className="flex">
                <label
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "21px",
                    color: "#1E293B",
                    width: "101px",
                    whiteSpace: "nowrap",
                  }}
                >
                  Description
                </label>
                <textarea
                  placeholder="Enter Description (If any)"
                  value={formData.description}
                  disabled={fieldsDisabled}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="outline-none resize-none placeholder:text-[#94A3B8] flex-1"
                  style={{
                    height: "108px",
                    background: "rgba(217, 217, 217, 0.16)",
                    borderRadius: "14px",
                    padding: "12px 24px",
                    fontFamily: "DM Sans",
                    fontWeight: 400,
                    fontSize: "16px",
                    color: "#1E293B",
                    marginLeft: "29px",
                    cursor: fieldsDisabled ? "not-allowed" : "text",
                  }}
                />
              </div>

              {/* Deposit to Dropdown (Dynamic) */}
              <div className="flex items-center">
                <label
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "21px",
                    color: "#1E293B",
                    width: "101px",
                    whiteSpace: "nowrap",
                  }}
                >
                  Deposit to
                </label>
                <div className="flex-1 relative ml-[29px]" ref={depositDropdownRef}>
                  <button
                    type="button"
                    disabled={fieldsDisabled}
                    onClick={() => !fieldsDisabled && setShowDepositDropdown(!showDepositDropdown)}
                    className="flex w-full items-center justify-between"
                    style={{
                      height: "46px",
                      background: "rgba(217, 217, 217, 0.16)",
                      borderRadius: "12px",
                      padding: "0 16px",
                      fontFamily: "DM Sans",
                      fontWeight: 600,
                      fontSize: "16px",
                      color: "#1E293B",
                      border: "none",
                      cursor: fieldsDisabled ? "not-allowed" : "pointer",
                      opacity: fieldsDisabled ? 0.6 : 1,
                    }}
                  >
                    <span className="truncate">
                      {accounts.find((a) => a.code === depositAccountCode)
                        ? `${accounts.find((a) => a.code === depositAccountCode)?.code} - ${
                            accounts.find((a) => a.code === depositAccountCode)?.name
                          }`
                        : accounts.length > 0
                        ? "Select account"
                        : "Loading accounts..."}
                    </span>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="text-[#64748B] flex-shrink-0"
                      style={{
                        transform: showDepositDropdown ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                      }}
                    >
                      <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </button>

                  {showDepositDropdown && (
                    <div
                      className="absolute left-0 right-0 z-50 mt-2 flex flex-col bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden"
                      style={{ bottom: "100%", marginBottom: "8px" }}
                    >
                      <div className="p-3 border-b border-[rgba(148,163,184,0.15)]">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            autoFocus
                            type="text"
                            placeholder="Search accounts..."
                            value={depositSearch}
                            onChange={(e) => setDepositSearch(e.target.value)}
                            className="w-full bg-[#F5F5F5] rounded-lg pl-10 pr-4 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                          />
                        </div>
                      </div>
                      <div className="max-h-[200px] overflow-y-auto">
                        {filteredDepositAccounts.length > 0 ? (
                          filteredDepositAccounts.map((account) => (
                            <div
                              key={account.id}
                              className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                                depositAccountCode === account.code
                                  ? "bg-[rgba(79,70,229,0.05)] text-red-600 font-medium"
                                  : "text-[#1E293B] hover:bg-[rgba(217,217,217,0.16)]"
                              }`}
                              onClick={() => handleDepositAccountSelect(account.code)}
                            >
                              <span className="text-sm">
                                {account.code} - {account.name}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="px-4 py-4 text-center text-sm text-[#94A3B8]">No accounts found</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col flex-1 gap-2">
              {(["amountReceived", "discount", "adjustment"] as const).map(
                (field) => {
                  const labels: Record<typeof field, string> = {
                    amountReceived: amountLabel,
                    discount: "Discount",
                    adjustment: "Adjustment",
                  };
                  return (
                    <div key={field} className="flex items-center">
                      <label
                        style={{
                          fontFamily: "DM Sans",
                          fontWeight: 600,
                          fontSize: "16px",
                          lineHeight: "21px",
                          color: "#1E293B",
                          width: "145px",
                          textAlign: "left",
                        }}
                      >
                        {labels[field]}
                      </label>
                      <div
                        className="relative flex-1"
                        style={{ marginLeft: "12px" }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            left: "25px",
                            top: "13px",
                            fontFamily: "Inter",
                            fontWeight: 400,
                            fontSize: "16px",
                            lineHeight: "19.36px",
                            color: "#000000",
                          }}
                        >
                          ₹
                        </span>
                        <input
                          type="number"
                          placeholder={
                            field === "amountReceived" ? "Enter the amount" : ""
                          }
                          value={formData[field]}
                          disabled={fieldsDisabled}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              [field]: e.target.value,
                            })
                          }
                          className="w-full outline-none placeholder:text-[#94A3B8]"
                          style={{
                            height: "48px",
                            background: "rgba(217, 217, 217, 0.16)",
                            borderRadius: "14px",
                            paddingLeft: "49px",
                            paddingRight: "24px",
                            fontFamily: "DM Sans",
                            fontWeight: 400,
                            fontSize: "16px",
                            color: "#1E293B",
                            cursor: fieldsDisabled ? "not-allowed" : "text",
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* Grand Total */}
          <div className="flex justify-end gap-[60px] mb-6">
            <div
              className="flex items-center"
              style={{ width: "calc(100% - 580px)" }}
            >
              <span
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "21px",
                  color: "#1E293B",
                  width: "145px",
                  textAlign: "left",
                }}
              >
                Grand Total
              </span>
              <span
                className="flex-1"
                style={{
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "28px",
                  lineHeight: "36.46px",
                  letterSpacing: "-0.02em",
                  color: "#000000",
                  textAlign: "right",
                }}
              >
                Rs. {calculateGrandTotal()}
              </span>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-between items-center">
            {linkedInvoice ? (
              <div
                className="flex items-center justify-between px-6"
                style={{
                  width: "fit-content",
                  height: "56px",
                  background: "rgba(20, 184, 166, 0.1)", // Teal-500 with opacity
                  border: "1px solid #14B8A6", // Teal-500
                  borderRadius: "14px",
                  gap: "20px",
                }}
              >
                <div className="flex items-center gap-3">
                  <Link size={20} color="#0D9488" /> {/* Teal-600 */}
                  <span
                    style={{
                      fontFamily: "DM Sans",
                      fontWeight: 600,
                      fontSize: "16px",
                      color: "#0F766E", // Teal-700
                    }}
                  >
                    Linked with {linkedInvoice.number}
                  </span>
                </div>
                {!viewMode && (
                  <button
                    onClick={() => {
                      setInvoice(null);
                    }}
                    className="p-2 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <Trash2 size={20} color="#4F46E5" />
                  </button>
                )}
              </div>
            ) : !viewMode ? (
              <button
                onClick={handleLinkPaymentClick}
                disabled={loadingInvoices}
                style={{
                  width: "165px",
                  height: "40px",
                  background: "#10B981",
                  borderRadius: "27px",
                  padding: "10px 32px",
                  gap: "8px",
                  margin: "0",
                  border: "none",
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "20px",
                  color: "#F6F7FB",
                  cursor: loadingInvoices ? "not-allowed" : "pointer",
                  opacity: loadingInvoices ? 0.8 : 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {loadingInvoices ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Loading...
                  </>
                ) : (
                  "Link Payment"
                )}
              </button>
            ) : null}
            <div className="flex gap-4" style={{ marginLeft: viewMode && !linkedInvoice ? 'auto' : undefined }}>
              <button
                onClick={onCancel}
                style={{
                  padding: "10px 24px",
                  background: "rgba(148, 163, 184, 0.2)",
                  borderRadius: "27px",
                  fontFamily: "DM Sans",
                  fontWeight: 600,
                  fontSize: "16px",
                  lineHeight: "20px",
                  color: "#94A3B8",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {viewMode && !editMode ? "Back" : "Cancel"}
              </button>
              {viewMode && !editMode && (
                <button
                  onClick={() => setEditMode(true)}
                  style={{
                    padding: "10px 32px",
                    background: "#4F46E5",
                    borderRadius: "27px",
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "20px",
                    color: "#F6F7FB",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  Edit
                </button>
              )}
              {(!viewMode || editMode) && (
                <button
                  onClick={handleSavePayment}
                  disabled={isSaving}
                  style={{
                    padding: "10px 32px",
                    background: "#4F46E5",
                    borderRadius: "27px",
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "16px",
                    lineHeight: "20px",
                    color: "#F6F7FB",
                    border: "none",
                    cursor: isSaving ? "not-allowed" : "pointer",
                    opacity: isSaving ? 0.7 : 1,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {isSaving && (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  )}
                  {isSaving ? "Saving..." : "Save Details"}
                </button>
              )}
            </div>
          </div>
        </>
      </div>

      {/* Invoice Linking Modal */}
      {showInvoiceSelection && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col p-8 m-4 shadow-2xl relative">
            <div className="flex justify-between items-center mb-6">
              <h2
                className="text-2xl font-bold text-[#1E293B]"
                style={{ fontFamily: "DM Sans" }}
              >
                Link Payment against Invoice
              </h2>
              <button
                onClick={() => setShowInvoiceSelection(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div className="overflow-auto flex-1">
              {loadingInvoices ? (
                <div className="flex flex-col justify-center items-center h-64 gap-3 text-gray-500">
                  <div className="w-8 h-8 border-4 border-gray-200 border-t-[#4F46E5] rounded-full animate-spin"></div>
                  <p>Loading invoices...</p>
                </div>
              ) : invoices.length === 0 ? (
                <div className="flex flex-col justify-center items-center h-64 gap-2 text-gray-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="opacity-50"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="9" y1="15" x2="15" y2="15"></line>
                  </svg>
                  <p>No confirmed unpaid invoices found for this party.</p>
                </div>
              ) : (
                <table
                  className="w-full text-left"
                  style={{ fontFamily: "DM Sans" }}
                >
                  <thead className="bg-gray-50 text-[#94A3B8] text-sm font-medium sticky top-0 z-10">
                    <tr>
                      <th className="py-3 px-4 rounded-tl-lg">Date & Time</th>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Party Name</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4 text-right">Balance Due</th>
                      <th className="py-3 px-4 text-center rounded-tr-lg">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-[#1E293B] text-sm">
                    {invoices.map((invoice) => {
                      const isSaleInvoice = "customerName" in invoice;
                      const partyName = isSaleInvoice
                        ? (invoice as SaleInvoiceApiResponse).customerName
                        : (invoice as PurchaseInvoiceApiResponse).vendor
                          ?.vendorName || "Unknown Vendor";
                      const invoiceNum = invoice.invoiceNumber;
                      const totalAmt = invoice.totalAmount;
                      const balAmt = invoice.balanceAmount;

                      return (
                        <tr
                          key={invoice.id}
                          className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                        >
                          <td className="py-4 px-4 font-medium">
                            {new Date(invoice.invoiceDate).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                            ,{" "}
                            {invoice.invoiceTime
                              ? new Date(
                                invoice.invoiceTime
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                              : "00:00"}
                          </td>
                          <td className="py-4 px-4 font-bold">{invoiceNum}</td>
                          <td className="py-4 px-4 font-bold">{partyName}</td>
                          <td className="py-4 px-4 font-bold text-right">
                            ₹ {totalAmt}
                          </td>
                          <td className="py-4 px-4 font-bold text-right">
                            Rs. {balAmt}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <button
                              className="bg-[#4F46E5] text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-[#be1238] transition-colors shadow-sm hover:shadow-md"
                              onClick={() => {
                                const amount =
                                  typeof invoice.balanceAmount === "string"
                                    ? parseFloat(invoice.balanceAmount)
                                    : invoice.balanceAmount;
                                setInvoice({
                                  id: invoice.id,
                                  number: invoice.invoiceNumber,
                                  amount: amount,
                                });
                                setFormData((prev) => ({
                                  ...prev,
                                  amountReceived: String(amount),
                                }));
                                setShowInvoiceSelection(false);
                              }}
                            >
                              Link Invoice
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {snackbar.show && (
        <div
          className={`fixed top-6 right-6 z-[110] flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${snackbar.type === "error"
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
          {/* Icon */}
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
          {/* Message */}
          <p className="flex-1">{snackbar.message}</p>
        </div>
      )}
    </>
  );
};

export default PaymentContent;
