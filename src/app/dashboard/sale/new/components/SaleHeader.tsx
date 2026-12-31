"use client";

import React, { useState, useRef, useEffect } from "react";
import { DateTimeDisplay } from "./DateTimeDisplay";
import { fetchCustomers, CustomerApiItem } from "../services/customerApi";
import { searchEmployees, Employee } from "../services/employeeApi";
import { QuickCreateCustomerModal } from "./QuickCreateCustomerModal";
import { EditCustomerModal } from "./EditCustomerModal";
import { Pencil } from "lucide-react";

interface SaleHeaderProps {
  type: string;
  onTypeChange: (type: string) => void;
  customerId: string;
  onCustomerIdChange: (value: string) => void;
  customerName: string;
  onCustomerNameChange: (value: string) => void;
  customerFound: boolean;
  customerPhone?: string;
  onCustomerChange?: (
    customerId: string,
    customerName: string,
    customerCode: string,
    phoneNumber?: string
  ) => void;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  onSalesPersonChange?: (
    salesmanId: string,
    salesmanCode: string,
    salesmanName: string
  ) => void;
  reference?: string;
  onReferenceChange?: (value: string) => void;
  orderDate?: string;
  orderTime?: string;
  onOrderDateChange?: (date: string) => void;
  onOrderTimeChange?: (time: string) => void;
  liveTimeUntilEdited?: boolean;
  invoiceSettings?: {
    invoiceEnableType?: boolean;
    invoiceDefaultType?: string | null;
    customTypeNames?: Record<string, string> | null;
    invoiceEnableReference?: boolean;
    invoiceEnableSalesman?: boolean;
  } | null;
  disabled?: boolean;
  invoiceNumber?: string;
  accounts?: Array<{ id: string; code: string; name: string }>;
  selectedAccountId?: string;
  onAccountSelect?: (accountCode: string) => void;
}

// Get type options from settings or use defaults
const getTypeOptions = (
  invoiceSettings?: SaleHeaderProps["invoiceSettings"]
): string[] => {
  if (!invoiceSettings?.invoiceEnableType) {
    return ["GENERAL"]; // If types are disabled, only show GENERAL
  }

  const options = ["GENERAL"]; // Always include GENERAL as base option

  // Add custom types from settings
  if (invoiceSettings.customTypeNames) {
    const customTypes = Object.keys(invoiceSettings.customTypeNames);
    customTypes.forEach((key) => {
      const label = invoiceSettings.customTypeNames![key];
      // Convert to uppercase for display
      const displayLabel = label.toUpperCase();
      if (!options.includes(displayLabel)) {
        options.push(displayLabel);
      }
    });
  }

  // If no custom types, add default LOCAL option
  if (options.length === 1) {
    options.push("LOCAL");
  }

  return options;
};

export const SaleHeader: React.FC<SaleHeaderProps> = ({
  type,
  onTypeChange,
  customerId,
  onCustomerIdChange,
  customerName,
  onCustomerNameChange: _onCustomerNameChange,
  customerFound: _customerFound,
  customerPhone,
  onCustomerChange,
  salesmanId = "",
  salesmanCode = "",
  salesmanName = "",
  onSalesPersonChange,
  reference: referenceProp = "",
  onReferenceChange,
  orderDate,
  orderTime,
  onOrderDateChange,
  onOrderTimeChange,
  liveTimeUntilEdited = false,
  invoiceSettings,
  disabled = false,
  invoiceNumber,
  accounts = [],
  selectedAccountId = "",
  onAccountSelect,
}) => {
  // Remove the void statements for onCustomerIdChange
  void _onCustomerNameChange;
  void _customerFound;
  void salesmanId;
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const [accountSearch, setAccountSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [reference, setReference] = useState(referenceProp);

  // Customer search states for Customer Name
  const [customerSearchQuery, setCustomerSearchQuery] = useState(customerName);
  const [customerSuggestions, setCustomerSuggestions] = useState<
    CustomerApiItem[]
  >([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  // Customer search states for Customer ID/Mobile
  const [customerIdSearchQuery, setCustomerIdSearchQuery] = useState("");
  const [customerIdSuggestions, setCustomerIdSuggestions] = useState<
    CustomerApiItem[]
  >([]);
  const [showCustomerIdSuggestions, setShowCustomerIdSuggestions] =
    useState(false);
  const [isLoadingCustomerIds, setIsLoadingCustomerIds] = useState(false);
  const [selectedCustomerPhone, setSelectedCustomerPhone] =
    useState<string>("");
  const customerIdSearchRef = useRef<HTMLDivElement>(null);

  // Sales person search states
  const [salesPersonSearchQuery, setSalesPersonSearchQuery] = useState(
    salesmanName || salesmanCode || ""
  );
  const [salesPersonSuggestions, setSalesPersonSuggestions] = useState<
    Employee[]
  >([]);
  const [showSalesPersonSuggestions, setShowSalesPersonSuggestions] =
    useState(false);
  const [isLoadingSalesPerson, setIsLoadingSalesPerson] = useState(false);
  const salesPersonSearchRef = useRef<HTMLDivElement>(null);

  // Quick create customer modal state
  const [isQuickCreateModalOpen, setIsQuickCreateModalOpen] = useState(false);
  const [quickCreateInitialName, setQuickCreateInitialName] = useState("");
  const [quickCreateInitialPhone, setQuickCreateInitialPhone] = useState("");

  // Edit customer modal state
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerApiItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Sync salesPersonSearchQuery with salesmanName prop
  useEffect(() => {
    if (salesmanName) {
      setSalesPersonSearchQuery(salesmanName);
    } else if (salesmanCode && !salesmanName) {
      setSalesPersonSearchQuery(salesmanCode);
    }
  }, [salesmanName, salesmanCode]);

  // Sync customerIdSearchQuery with customerId prop
  useEffect(() => {
    if (customerId && !customerIdSearchQuery) {
      setCustomerIdSearchQuery(customerId);
    }
  }, [customerId, customerIdSearchQuery]);

  // Sync selectedCustomerPhone with customerPhone prop
  useEffect(() => {
    if (customerPhone) {
      setSelectedCustomerPhone(customerPhone);
    }
  }, [customerPhone]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target as Node)
      ) {
        setIsAccountDropdownOpen(false);
        setAccountSearch("");
      }
      if (
        customerSearchRef.current &&
        !customerSearchRef.current.contains(event.target as Node)
      ) {
        setShowCustomerSuggestions(false);
      }
      if (
        customerIdSearchRef.current &&
        !customerIdSearchRef.current.contains(event.target as Node)
      ) {
        setShowCustomerIdSuggestions(false);
      }
      if (
        salesPersonSearchRef.current &&
        !salesPersonSearchRef.current.contains(event.target as Node)
      ) {
        setShowSalesPersonSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Debounced customer name search
  useEffect(() => {
    if (!customerSearchQuery.trim() || customerSearchQuery === customerName) {
      setCustomerSuggestions([]);
      setShowCustomerSuggestions(false);
      return;
    }

    setIsLoadingCustomers(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await fetchCustomers(customerSearchQuery);
        setCustomerSuggestions(results);
        setShowCustomerSuggestions(true);

        // Show suggestions even if only one result
        if (results.length > 0) {
          setCustomerSuggestions(results);
          setShowCustomerSuggestions(true);
        }
        // Show empty dropdown if no results
        else if (results.length === 0) {
          setShowCustomerSuggestions(true);
        }
      } catch (error) {
        console.error("Error fetching customers:", error);
        setCustomerSuggestions([]);
        setShowCustomerSuggestions(true);
      } finally {
        setIsLoadingCustomers(false);
      }
    }, 800); // Wait for user to stop typing

    return () => clearTimeout(timeout);
  }, [customerSearchQuery, customerName]);

  // Debounced customer ID/mobile search
  useEffect(() => {
    if (!customerIdSearchQuery.trim()) {
      setCustomerIdSuggestions([]);
      setShowCustomerIdSuggestions(false);
      return;
    }

    // Don't search if the value matches the currently selected customer code
    if (customerIdSearchQuery === customerId) {
      setCustomerIdSuggestions([]);
      setShowCustomerIdSuggestions(false);
      return;
    }

    setIsLoadingCustomerIds(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await fetchCustomers(customerIdSearchQuery);
        setCustomerIdSuggestions(results);
        setShowCustomerIdSuggestions(true);

        // Show suggestions even if only one result
        if (results.length > 0) {
          setCustomerIdSuggestions(results);
          setShowCustomerIdSuggestions(true);
        }
        // Show empty dropdown if no results
        else if (results.length === 0) {
          setShowCustomerIdSuggestions(true);
        }
      } catch (error) {
        console.error("Error fetching customers by ID/mobile:", error);
        setCustomerIdSuggestions([]);
        setShowCustomerIdSuggestions(true);
      } finally {
        setIsLoadingCustomerIds(false);
      }
    }, 800); // Wait for user to stop typing

    return () => clearTimeout(timeout);
  }, [customerIdSearchQuery, customerId]);

  // Debounced sales person search
  useEffect(() => {
    if (
      !salesPersonSearchQuery.trim() ||
      salesPersonSearchQuery === salesmanName ||
      salesPersonSearchQuery === salesmanCode
    ) {
      setSalesPersonSuggestions([]);
      setShowSalesPersonSuggestions(false);
      return;
    }

    setIsLoadingSalesPerson(true);
    const timeout = setTimeout(async () => {
      try {
        const employees = await searchEmployees(salesPersonSearchQuery);
        setSalesPersonSuggestions(employees);
        setShowSalesPersonSuggestions(employees.length > 0);

        // Auto-fill if only one result
        if (employees.length === 1) {
          const employee = employees[0];
          setSalesPersonSearchQuery(employee.name);
          setShowSalesPersonSuggestions(false);
          if (onSalesPersonChange) {
            onSalesPersonChange(
              employee.id,
              employee.employeeCode,
              employee.name
            );
          }
        }
      } catch (error) {
        console.error("Error searching employees:", error);
        setSalesPersonSuggestions([]);
      } finally {
        setIsLoadingSalesPerson(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salesPersonSearchQuery, salesmanName, salesmanCode]);

  const handleCustomerSelect = (customer: CustomerApiItem) => {
    setCustomerSearchQuery(customer.customerName);
    setShowCustomerSuggestions(false);
    setCustomerIdSearchQuery(customer.customerCode);
    setSelectedCustomerPhone(customer.phoneNumber || "");
    setSelectedCustomer(customer);
    if (onCustomerChange) {
      onCustomerChange(
        customer.id,
        customer.customerName,
        customer.customerCode,
        customer.phoneNumber
      );
    }
  };

  const handleCustomerIdSelect = (customer: CustomerApiItem) => {
    setCustomerIdSearchQuery(customer.customerCode);
    setCustomerSearchQuery(customer.customerName);
    setShowCustomerIdSuggestions(false);
    setSelectedCustomerPhone(customer.phoneNumber || "");
    setSelectedCustomer(customer);
    if (onCustomerChange) {
      onCustomerChange(
        customer.id,
        customer.customerName,
        customer.customerCode,
        customer.phoneNumber
      );
    }
  };

  const clearActiveCustomer = (
    preserveIdQuery?: boolean,
    preserveNameQuery?: boolean
  ) => {
    // Clear search queries (unless preserved)
    if (!preserveIdQuery) {
      setCustomerIdSearchQuery("");
    }
    if (!preserveNameQuery) {
      setCustomerSearchQuery("");
    }

    // Clear selected customer phone
    setSelectedCustomerPhone("");

    // Clear suggestions and hide dropdowns
    setCustomerIdSuggestions([]);
    setCustomerSuggestions([]);
    setShowCustomerIdSuggestions(false);
    setShowCustomerSuggestions(false);

    // Clear selected customer object
    setSelectedCustomer(null);

    // Clear customer in parent component
    if (onCustomerChange) {
      onCustomerChange("", "", "", "");
    }
  };

  const handleQuickCreateSuccess = (customer: CustomerApiItem) => {
    console.log('[SaleHeader] handleQuickCreateSuccess called with customer:', customer);

    // Update search queries with new customer info
    setCustomerIdSearchQuery(customer.customerCode);
    setCustomerSearchQuery(customer.customerName);
    setSelectedCustomerPhone(customer.phoneNumber || "");
    setSelectedCustomer(customer);

    // Use ID if available, otherwise use customerCode as fallback
    const customerId = customer.id || customer.customerCode;
    console.log('[SaleHeader] Using customerId:', customerId, '(id:', customer.id, ', code:', customer.customerCode, ')');

    // Call onCustomerChange to select the new customer
    if (onCustomerChange) {
      console.log('[SaleHeader] Calling onCustomerChange with:', {
        customerId,
        customerName: customer.customerName,
        customerCode: customer.customerCode,
        phoneNumber: customer.phoneNumber
      });
      onCustomerChange(
        customerId,
        customer.customerName,
        customer.customerCode,
        customer.phoneNumber
      );
    }

    // Mark that customer was successfully created before closing modal
    wasCustomerCreated.current = true;

    // Close dropdown and modal
    setShowCustomerIdSuggestions(false);
    setIsQuickCreateModalOpen(false);
  };

  const handleEditSuccess = (updatedCustomer: CustomerApiItem) => {
    // Update local state with new details
    setSelectedCustomer(updatedCustomer);
    setCustomerSearchQuery(updatedCustomer.customerName);
    setCustomerIdSearchQuery(updatedCustomer.customerCode);
    setSelectedCustomerPhone(updatedCustomer.phoneNumber || "");

    // Notify parent
    if (onCustomerChange) {
      onCustomerChange(
        updatedCustomer.id,
        updatedCustomer.customerName,
        updatedCustomer.customerCode,
        updatedCustomer.phoneNumber
      );
    }
  };

  const handleSalesPersonSelect = (employee: Employee) => {
    setSalesPersonSearchQuery(employee.name);
    setShowSalesPersonSuggestions(false);
    if (onSalesPersonChange) {
      onSalesPersonChange(employee.id, employee.employeeCode, employee.name);
    }
  };

  const handleReferenceChange = (value: string) => {
    setReference(value);
    if (onReferenceChange) {
      onReferenceChange(value);
    }
  };

  // Sync reference prop with local state
  useEffect(() => {
    if (referenceProp !== reference) {
      setReference(referenceProp);
    }
  }, [referenceProp, reference]);

  const typeOptions = getTypeOptions(invoiceSettings);
  const showType = invoiceSettings?.invoiceEnableType !== false; // Default to true if not specified
  const showReference = invoiceSettings?.invoiceEnableReference !== false; // Default to true if not specified
  const showSalesPerson = invoiceSettings?.invoiceEnableSalesman !== false; // Default to true if not specified

  // Track if customer was successfully created to avoid clearing on modal close
  const wasCustomerCreated = useRef(false);

  const handleQuickCreateModalClose = () => {
    // Only clear customer if modal was cancelled (not after successful creation)
    if (!wasCustomerCreated.current) {
      console.log('[SaleHeader] Modal closed without creating customer, clearing fields');
      clearActiveCustomer(false, false);
    } else {
      console.log('[SaleHeader] Modal closed after successful creation, keeping customer selected');
      wasCustomerCreated.current = false; // Reset for next time
    }
    setIsQuickCreateModalOpen(false);
  };

  return (
    <div className="flex flex-col justify-center gap-6">
      {/* Form Fields Row 0: Invoice Number (Read-only, shown only if provided) */}
      {invoiceNumber && (
        <div className="flex gap-[31px]">
          <div className="flex gap-12 w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
                  Invoice Number
                </label>
              </div>
              <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
                <span className="text-[#1E293B] font-semibold text-base leading-[21px]">
                  {invoiceNumber}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form Fields Row 1: Type (with Date & Time inline on the right) */}
      {(showType || onOrderDateChange) && (
        <div className="flex gap-[31px]">
          {/* Type Selector */}
          {showType && (
          <div className="flex gap-12 w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                  Type
                </label>
              </div>
              <div className="relative" ref={dropdownRef}>
                <div className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center justify-between ${disabled
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer"
                  }`}
                  onClick={() =>
                    !disabled && setIsDropdownOpen(!isDropdownOpen)
                  }
                >
                  <span className="text-[#1E293B] font-semibold text-base leading-[21px]">
                    {type}
                  </span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-[#64748B]"
                    style={{
                      transform: isDropdownOpen
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <path
                      d="M6 8.59L12 14.59L18 8.59"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                {/* Dropdown Menu */}
                {isDropdownOpen && !disabled && (
                  <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-10">
                    {typeOptions.map((option) => (
                      <div
                        key={option}
                        className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                        onClick={() => {
                          if (!disabled) {
                            onTypeChange(option);
                            setIsDropdownOpen(false);
                          }
                        }}
                      >
                        <span className="text-[#1E293B] font-medium text-base leading-[21px]">
                          {option}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

          {/* Date & Time — stays visible when sale types are turned off */}
          <div className="flex gap-12 w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                  Date &amp; Time
                </label>
              </div>
              <DateTimeDisplay
                date={orderDate}
                time={orderTime}
                onDateChange={onOrderDateChange}
                onTimeChange={onOrderTimeChange}
                liveTimeUntilEdited={liveTimeUntilEdited}
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      )}

      {/* Form Fields Row 2: Accounts */}
      <div className="flex gap-[31px]">
        {/* Accounts Dropdown */}
        <div className="flex gap-12 w-[495px]">
          <div className="flex justify-between items-center w-[495px]">
            <div className="h-[27px] flex items-center">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                Accounts
              </label>
            </div>
            <div className="relative" ref={accountDropdownRef}>
              <div
                className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center justify-between ${
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }`}
                onClick={() => {
                  if (disabled) return;
                  setIsAccountDropdownOpen(!isAccountDropdownOpen);
                  if (!isAccountDropdownOpen) setAccountSearch("");
                }}
              >
                <span className="text-[#1E293B] font-semibold text-base leading-[21px] truncate">
                  {accounts.find((a) => a.code === selectedAccountId)
                    ? `${accounts.find((a) => a.code === selectedAccountId)!.code} - ${accounts.find((a) => a.code === selectedAccountId)!.name}`
                    : "Select account"}
                </span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-[#64748B] flex-shrink-0"
                  style={{
                    transform: isAccountDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.2s ease",
                  }}
                >
                  <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>

              {/* Accounts Dropdown Menu */}
              {isAccountDropdownOpen && !disabled && (
                <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-10">
                  {/* Search input */}
                  <div className="px-3 py-2 border-b border-[rgba(148,163,184,0.15)]">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search accounts..."
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[#F5F5F5] rounded-lg px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                    />
                  </div>
                  {/* List */}
                  <div className="max-h-[240px] overflow-y-auto">
                    {accounts.length === 0 ? (
                      <div className="px-6 py-3 text-[#94A3B8] text-sm">Loading accounts...</div>
                    ) : (() => {
                      const filtered = accounts.filter((a) =>
                        accountSearch.trim() === "" ||
                        a.code.toLowerCase().includes(accountSearch.toLowerCase()) ||
                        a.name.toLowerCase().includes(accountSearch.toLowerCase())
                      );
                      return filtered.length === 0 ? (
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">No accounts found</div>
                      ) : (
                        filtered.map((account) => (
                          <div
                            key={account.id}
                            className={`px-6 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                              selectedAccountId === account.code
                                ? "bg-[rgba(79,70,229,0.05)]"
                                : "hover:bg-[rgba(217,217,217,0.16)]"
                            }`}
                            onClick={() => {
                              onAccountSelect?.(account.code);
                              setIsAccountDropdownOpen(false);
                              setAccountSearch("");
                            }}
                          >
                            <span className="text-[#1E293B] font-medium text-sm">
                              {account.code} - {account.name}
                            </span>
                          </div>
                        ))
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Form Fields Row 3: Customer ID & Customer Name */}
      <div className="flex gap-[31px]">
        {/* Customer ID with Search */}
        <div className="flex gap-12 w-[495px]">
          <div className="flex flex-col w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                  Customer ID
                </label>
              </div>
              <div
                className="flex justify-end items-center w-[350px] relative"
                ref={customerIdSearchRef}
              >
                <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
                  <input
                    type="text"
                    value={customerIdSearchQuery}
                    onChange={(e) => {
                      if (disabled) return;
                      // Clear active customer when editing Customer ID (preserve the new ID value)
                      clearActiveCustomer(true, false);
                      const newValue = e.target.value;
                      setCustomerIdSearchQuery(newValue);
                      // Call onCustomerIdChange to update parent state
                      if (onCustomerIdChange) {
                        onCustomerIdChange(newValue);
                      }
                    }}
                    onFocus={() => {
                      if (disabled) return;
                      if (customerIdSuggestions.length > 0) {
                        setShowCustomerIdSuggestions(true);
                      }
                    }}
                    placeholder="Enter customer ID or mobile number"
                    disabled={disabled}
                    className="bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                {/* Customer ID Suggestions Dropdown */}
                {!disabled &&
                  customerIdSearchQuery.trim() &&
                  (showCustomerIdSuggestions || isLoadingCustomerIds) && (
                    <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                      {isLoadingCustomerIds ? (
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">
                          Searching...
                        </div>
                      ) : customerIdSuggestions.length > 0 ? (
                        customerIdSuggestions.map((customer) => (
                          <div
                            key={customer.id}
                            className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                            onClick={() =>
                              !disabled && handleCustomerIdSelect(customer)
                            }
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-[#1E293B] font-semibold text-sm">
                                {customer.customerName}
                              </span>
                              <div className="flex gap-2 text-xs text-[#64748B]">
                                <span>Code: {customer.customerCode}</span>
                                {customer.phoneNumber && (
                                  <>
                                    <span>•</span>
                                    <span>{customer.phoneNumber}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col">
                          <div className="px-6 py-3 text-[#94A3B8] text-sm">
                            No customers found
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!disabled) {
                                setQuickCreateInitialName("");
                                // Only populate phone if customer ID is purely numbers
                                if (/^\d+$/.test(customerIdSearchQuery)) {
                                  setQuickCreateInitialPhone(customerIdSearchQuery);
                                } else {
                                  setQuickCreateInitialPhone("");
                                }
                                setIsQuickCreateModalOpen(true);
                              }
                            }}
                            disabled={disabled}
                            className="px-6 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            + Add New Customer
                          </button>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>
            {/* Display selected customer phone number */}
            {selectedCustomerPhone && (
              <div className="mt-1 pl-[145px]">
                <span className="text-[#22C55E] text-sm font-medium">
                  Mobile Number : {selectedCustomerPhone}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Customer Name with Autocomplete */}
        <div className="flex justify-between items-center gap-12 w-[495px]">
          <div className="h-[27px] flex items-center">
            <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
              Customer Name
            </label>
          </div>
          <div
            className="flex justify-end items-center w-[350px] relative"
            ref={customerSearchRef}
          >
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
              <input
                type="text"
                value={customerSearchQuery}
                onChange={(e) => {
                  if (disabled) return;
                  // Clear active customer when editing Customer Name (preserve the new name value)
                  clearActiveCustomer(false, true);
                  setCustomerSearchQuery(e.target.value);
                }}
                onFocus={() => {
                  if (disabled) return;
                  if (customerSuggestions.length > 0) {
                    setShowCustomerSuggestions(true);
                  }
                }}
                placeholder="Search customer name..."
                disabled={disabled}
                className="bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:opacity-60"
              />
              {selectedCustomer && (
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="ml-2 p-1.5 rounded-full hover:bg-gray-100 text-[#4F46E5] transition-colors"
                  title="Edit Customer"
                >
                  <Pencil size={16} />
                </button>
              )}
            </div>

            {/* Customer Suggestions Dropdown */}
            {!disabled &&
              customerSearchQuery.trim() &&
              (showCustomerSuggestions || isLoadingCustomers) && (
                <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                  {isLoadingCustomers ? (
                    <div className="px-6 py-3 text-[#94A3B8] text-sm">
                      Searching...
                    </div>
                  ) : customerSuggestions.length > 0 ? (
                    customerSuggestions.map((customer) => (
                      <div
                        key={customer.id}
                        className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                        onClick={() =>
                          !disabled && handleCustomerSelect(customer)
                        }
                      >
                        <div className="flex flex-col gap-1">
                          <span className="text-[#1E293B] font-semibold text-sm">
                            {customer.customerName}
                          </span>
                          <div className="flex gap-2 text-xs text-[#64748B]">
                            <span>Code: {customer.customerCode}</span>
                            {customer.phoneNumber && (
                              <>
                                <span>•</span>
                                <span>{customer.phoneNumber}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col">
                      <div className="px-6 py-3 text-[#94A3B8] text-sm">
                        No customers found
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!disabled) {
                            setQuickCreateInitialName(customerSearchQuery);
                            setQuickCreateInitialPhone("");
                            setIsQuickCreateModalOpen(true);
                          }
                        }}
                        disabled={disabled}
                        className="px-6 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        + Add New Customer
                      </button>
                    </div>
                  )}
                </div>
              )}
          </div>
        </div>
      </div>

      {/* Form Fields Row 4: Sales Person & Reference */}
      {(showSalesPerson || showReference) && (
        <div className="flex gap-[31px]">
          {/* Sales Person */}
          {showSalesPerson && (
            <div className="flex gap-12 w-[495px]">
              <div className="flex justify-between items-center w-[495px]">
                <div className="h-[27px] flex items-center">
                  <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
                    Sales Person
                  </label>
                </div>
                <div
                  className="flex justify-end items-center w-[350px] relative"
                  ref={salesPersonSearchRef}
                >
                  <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
                    <input
                      type="text"
                      placeholder="Search sales person..."
                      value={salesPersonSearchQuery}
                      onChange={(e) => {
                        if (disabled) return;
                        setSalesPersonSearchQuery(e.target.value);
                      }}
                      onFocus={() => {
                        if (disabled) return;
                        if (salesPersonSuggestions.length > 0) {
                          setShowSalesPersonSuggestions(true);
                        }
                      }}
                      disabled={disabled}
                      className="bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>

                  {/* Sales Person Suggestions Dropdown */}
                  {!disabled &&
                    (showSalesPersonSuggestions || isLoadingSalesPerson) && (
                      <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                        {isLoadingSalesPerson ? (
                          <div className="px-6 py-3 text-[#94A3B8] text-sm">
                            Searching...
                          </div>
                        ) : salesPersonSuggestions.length > 0 ? (
                          salesPersonSuggestions.map((employee) => (
                            <div
                              key={employee.id}
                              className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                              onClick={() =>
                                !disabled && handleSalesPersonSelect(employee)
                              }
                            >
                              <div className="flex flex-col gap-1">
                                <span className="text-[#1E293B] font-semibold text-sm">
                                  {employee.name}
                                </span>
                                <div className="flex gap-2 text-xs text-[#64748B]">
                                  {employee.employeeCode && (
                                    <span>Code: {employee.employeeCode}</span>
                                  )}
                                  {employee.jobTitle && (
                                    <>
                                      {employee.employeeCode && <span>•</span>}
                                      <span>{employee.jobTitle}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="px-6 py-3 text-[#94A3B8] text-sm">
                            No sales persons found
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* Reference */}
          {showReference && (
            <div className="flex gap-12 w-[495px]">
              <div className="flex justify-between items-center w-[495px]">
                <div className="h-[27px] flex items-center">
                  <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                    Reference
                  </label>
                </div>
                <div className="flex justify-end items-center w-[350px]">
                  <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
                    <input
                      type="text"
                      placeholder="Enter referrer name"
                      value={reference}
                      onChange={(e) => {
                        if (disabled) return;
                        handleReferenceChange(e.target.value);
                      }}
                      disabled={disabled}
                      className="bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Create Customer Modal */}
      <QuickCreateCustomerModal
        isOpen={isQuickCreateModalOpen}
        onClose={handleQuickCreateModalClose}
        onSuccess={handleQuickCreateSuccess}
        initialName={quickCreateInitialName}
        initialPhone={quickCreateInitialPhone}
      />

      <EditCustomerModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={handleEditSuccess}
        customer={selectedCustomer}
      />
    </div>
  );
};
