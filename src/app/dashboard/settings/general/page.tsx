"use client";

import { DEMO_MODE } from '@/lib/demo/config';
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import type { SingleValue } from "react-select";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import {
  GeneralSettingsPayload,
  PasswordUpdatePayload,
  saveGeneralSettings,
  updatePassword,
} from "./services/generalSettingsApi";
import { useAuthContext } from "@/context/AuthContext";
import { useSettingsContext } from "../context/SettingsContext";
import { CustomDateInput } from "@/components/CustomDateInput";
import { getBankAccounts, BankAccountResponse } from "./services/bankAccountApi";
import AddBankAccountModal from "./components/AddBankAccountModal";

// react-select generates dynamic IDs that can differ between server and client,
// so we disable SSR for it to avoid hydration mismatches. While the bundle
// loads, render a skeleton in the same space to avoid layout jumps.
const Select = dynamic(() => import("react-select"), {
  ssr: false,
  loading: () => (
    <div className="h-12 rounded-[14px] bg-gray-100 animate-pulse" />
  ),
});

type GeneralSettingsFormData = {
  country: string;
  currency: string;
  fromDate: string;
  toDate: string;
  stopSaleOnNegativeStock: boolean;
  bankAccountId: string;
};

type GeneralSettingsErrors = Partial<
  Record<keyof GeneralSettingsFormData | "dateRange", string>
>;

type PasswordUpdateFormData = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type PasswordUpdateErrors = Partial<
  Record<keyof PasswordUpdateFormData, string>
>;

const COUNTRY_OPTIONS = [
  { value: "India", label: "India" },
  { value: "Bahrain", label: "Bahrain" },
  { value: "Kuwait", label: "Kuwait" },
  { value: "Oman", label: "Oman" },
  { value: "Qatar", label: "Qatar" },
  { value: "Saudi Arabia", label: "Saudi Arabia" },
  { value: "United Arab Emirates", label: "United Arab Emirates" },
];

const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  India: "INR - Indian Rupee",
  Bahrain: "BHD - Bahraini Dinar",
  Kuwait: "KWD - Kuwaiti Dinar",
  Oman: "OMR - Omani Rial",
  Qatar: "QAR - Qatari Riyal",
  "Saudi Arabia": "SAR - Saudi Riyal",
  "United Arab Emirates": "AED - UAE Dirham",
};

const selectStyles = {
  control: (provided: unknown, state: { isFocused: boolean }) => ({
    ...(provided as Record<string, unknown>),
    borderRadius: 14,
    minHeight: 48,
    border: state.isFocused ? "1px solid #4F46E5" : "1px solid transparent",
    backgroundColor: "rgba(217, 217, 217, 0.16)",
    boxShadow: "none",
    paddingLeft: 4,
    fontFamily: "DM Sans",
    fontSize: 16,
    "&:hover": {
      border: state.isFocused ? "1px solid #4F46E5" : "1px solid rgba(79, 70, 229, 0.3)",
    },
  }),
  placeholder: (provided: unknown) => ({
    ...(provided as Record<string, unknown>),
    color: "#94A3B8",
  }),
  menu: (provided: unknown) => ({
    ...(provided as Record<string, unknown>),
    borderRadius: 14,
    overflow: "hidden",
    zIndex: 20,
  }),
  option: (provided: unknown, state: { isSelected: boolean; isFocused: boolean }) => ({
    ...(provided as Record<string, unknown>),
    backgroundColor: state.isSelected
      ? "#4F46E5"
      : state.isFocused
        ? "rgba(79, 70, 229, 0.1)"
        : "transparent",
    color: state.isSelected ? "#FFFFFF" : "#1E293B",
    "&:active": {
      backgroundColor: "rgba(79, 70, 229, 0.2)",
    },
    cursor: "pointer",
    fontFamily: "DM Sans",
  }),
  singleValue: (provided: unknown) => ({
    ...(provided as Record<string, unknown>),
    color: "#1E293B",
    fontFamily: "DM Sans",
  }),
};

function validatePasswordPolicy(password: string): string | null {
  if (!password) return "New password is required";
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one number";
  }
  return null;
}

export default function GeneralSettingsPage() {
  useAuthContext();
  const { generalSettings, isLoading: settingsLoading, refreshSettings } = useSettingsContext();
  const [generalForm, setGeneralForm] = useState<GeneralSettingsFormData>({
    country: "",
    currency: "",
    fromDate: "",
    toDate: "",
    stopSaleOnNegativeStock: false,
    bankAccountId: "",
  });
  const [bankAccounts, setBankAccounts] = useState<BankAccountResponse[]>([]);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [initialGeneralForm, setInitialGeneralForm] =
    useState<GeneralSettingsFormData | null>(null);
  const [generalErrors, setGeneralErrors] = useState<GeneralSettingsErrors>({});
  const [generalLoading, setGeneralLoading] = useState(false);
  const [generalInitialLoading, setGeneralInitialLoading] = useState(true);
  const [generalDirty, setGeneralDirty] = useState(false);
  const [generalToast, setGeneralToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const [passwordForm, setPasswordForm] = useState<PasswordUpdateFormData>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState<PasswordUpdateErrors>(
    {}
  );
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordDirty, setPasswordDirty] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const fetchAccounts = async () => {
    try {
      const data = await getBankAccounts();
      setBankAccounts(data);
    } catch (error) {
      console.error("Failed to fetch bank accounts:", error);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  // Auto-hide general settings toast
  useEffect(() => {
    if (!generalToast) return;
    const timer = setTimeout(() => {
      setGeneralToast(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [generalToast]);

  useEffect(() => {
    if (!generalSettings || settingsLoading) {
      setGeneralInitialLoading(true);
      return;
    }

    const data = generalSettings;

    // Map backend currency code (e.g. "INR") to UI country + display currency
    let mappedCountry = "";
    let mappedCurrencyDisplay = "";

    if (data.currency) {
      const match = Object.entries(COUNTRY_CURRENCY_MAP).find(
        ([, display]) => display.startsWith(`${data.currency} `)
      );
      if (match) {
        mappedCountry = match[0];
        mappedCurrencyDisplay = match[1];
      } else {
        // Fallback: keep raw currency code if we don't know the mapping
        mappedCurrencyDisplay = data.currency;
      }
    }

    const mappedForm: GeneralSettingsFormData = {
      country: mappedCountry,
      currency: mappedCurrencyDisplay,
      fromDate: data.financialYearStart ?? "",
      toDate: data.financialYearEnd ?? "",
      stopSaleOnNegativeStock: data.stopSaleOnNegativeStock ?? false,
      bankAccountId: (data.bankAccountId as string) ?? "",
    };

    setGeneralForm(mappedForm);
    setInitialGeneralForm(mappedForm);
    setGeneralDirty(false);
    setGeneralInitialLoading(false);
  }, [generalSettings, settingsLoading]);

  const isGeneralFormEqual = (
    a: GeneralSettingsFormData,
    b: GeneralSettingsFormData
  ) =>
    a.country === b.country &&
    a.currency === b.currency &&
    a.fromDate === b.fromDate &&
    a.toDate === b.toDate &&
    a.stopSaleOnNegativeStock === b.stopSaleOnNegativeStock &&
    a.bankAccountId === b.bankAccountId;

  const handleCountryChange = (option: unknown) => {
    const typedOption = option as SingleValue<{ value: string; label: string }>;
    const country = typedOption?.value ?? "";
    const currency = COUNTRY_CURRENCY_MAP[country] ?? "";
    setGeneralForm((prev) => {
      const next: GeneralSettingsFormData = {
        ...prev,
        country,
        currency,
      };
      if (initialGeneralForm) {
        setGeneralDirty(!isGeneralFormEqual(next, initialGeneralForm));
      } else {
        setGeneralDirty(true);
      }
      return next;
    });
    setGeneralErrors((prev) => ({ ...prev, country: undefined }));
  };

  const handleGeneralInputChange = (
    field: keyof GeneralSettingsFormData,
    value: string | boolean
  ) => {
    setGeneralForm((prev) => {
      const next: GeneralSettingsFormData = {
        ...prev,
        [field]: value,
      };
      if (initialGeneralForm) {
        setGeneralDirty(!isGeneralFormEqual(next, initialGeneralForm));
      } else {
        setGeneralDirty(true);
      }
      return next;
    });
    setGeneralErrors((prev) => ({
      ...prev,
      [field]: undefined,
      dateRange: undefined,
    }));
  };

  const handleAccountChange = (option: unknown) => {
    const typedOption = option as SingleValue<{ value: string; label: string }>;
    if (typedOption?.value === "add_new") {
      setIsAddAccountModalOpen(true);
      return;
    }
    handleGeneralInputChange("bankAccountId", typedOption?.value ?? "");
  };

  const validateGeneralForm = (): boolean => {
    const errors: GeneralSettingsErrors = {};
    if (!generalForm.country) {
      errors.country = "Country is required";
    }
    if (!generalForm.fromDate) {
      errors.fromDate = "From date is required";
    }
    if (!generalForm.toDate) {
      errors.toDate = "To date is required";
    }

    if (generalForm.fromDate && generalForm.toDate) {
      const from = new Date(generalForm.fromDate);
      const to = new Date(generalForm.toDate);
      if (!(to.getTime() > from.getTime())) {
        errors.dateRange = "End date must be greater than start date";
      }
    }

    setGeneralErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveGeneral = async () => {
    if (!validateGeneralForm()) return;

    // Derive currency display and code (e.g. "INR - Indian Rupee" -> "INR")
    const currencyDisplay =
      generalForm.currency ||
      COUNTRY_CURRENCY_MAP[generalForm.country] ||
      generalForm.currency;
    const currencyCode =
      currencyDisplay?.split(" - ")[0] || currencyDisplay || "";

    const payload: GeneralSettingsPayload = {
      country: generalForm.country,
      currency: currencyCode,
      financialYearFrom: generalForm.fromDate,
      financialYearTo: generalForm.toDate,
      stopSaleOnNegativeStock: generalForm.stopSaleOnNegativeStock,
      // The live API does not know this field yet
      ...(DEMO_MODE && { bankAccountId: generalForm.bankAccountId }),
    };

    try {
      setGeneralLoading(true);
      const response = await saveGeneralSettings(payload);
      setGeneralToast({
        message: response.message ?? "General settings saved successfully.",
        type: "success",
      });
      const syncedForm: GeneralSettingsFormData = {
        country: generalForm.country,
        currency: currencyDisplay,
        fromDate: generalForm.fromDate,
        toDate: generalForm.toDate,
        stopSaleOnNegativeStock: generalForm.stopSaleOnNegativeStock,
        bankAccountId: generalForm.bankAccountId,
      };
      setInitialGeneralForm(syncedForm);
      setGeneralDirty(false);
      // Refresh settings from context to sync with backend
      await refreshSettings();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save general settings.";
      setGeneralToast({
        message,
        type: "error",
      });
    } finally {
      setGeneralLoading(false);
    }
  };

  const handlePasswordInputChange = (
    field: keyof PasswordUpdateFormData,
    value: string
  ) => {
    setPasswordForm((prev) => {
      const next: PasswordUpdateFormData = {
        ...prev,
        [field]: value,
      };
      setPasswordDirty(
        !!(next.currentPassword || next.newPassword || next.confirmPassword)
      );
      return next;
    });
    setPasswordErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validatePasswordForm = (): boolean => {
    const errors: PasswordUpdateErrors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = "Current password is required";
    }

    const passwordPolicyError = validatePasswordPolicy(
      passwordForm.newPassword
    );
    if (passwordPolicyError) {
      errors.newPassword = passwordPolicyError;
    }

    if (!passwordForm.confirmPassword) {
      errors.confirmPassword = "Confirm password is required";
    } else if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSavePassword = async () => {
    setPasswordMessage(null);
    if (!validatePasswordForm()) return;

    const payload: PasswordUpdatePayload = {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
      confirmPassword: passwordForm.confirmPassword,
    };

    try {
      setPasswordLoading(true);
      const response = await updatePassword(payload);
      setPasswordMessage(response.message ?? "Password updated successfully.");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordDirty(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update password.";
      setPasswordMessage(message);
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      {/* Breadcrumb */}
      <nav className="mb-3 text-sm" aria-label="Breadcrumb">
        <ol
          className="flex items-center gap-2 text-[#64748B]"
          style={{ fontFamily: "DM Sans" }}
        >
          <li>
            <Link
              href="/dashboard/settings"
              className="hover:text-[#4F46E5] transition-colors"
            >
              Settings
            </Link>
          </li>
          <li className="text-[#94A3B8]">/</li>
          <li className="text-[#1E293B] font-medium">General</li>
        </ol>
      </nav>

      <div className="flex flex-col gap-10">
        {/* General Settings Card */}
        <section className="w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-8">
          <h2
            className="text-xl font-bold text-[#0F172A]"
            style={{ fontFamily: "DM Sans" }}
          >
            General Settings
          </h2>

          {/* Currency & Financial Year Row */}
          <div className="flex flex-col gap-6 md:flex-row md:gap-[129px]">
            {/* Currency / Country */}
            <div className="flex-1 flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Currency
              </label>
              <Select
                options={COUNTRY_OPTIONS}
                placeholder="Select your country"
                value={
                  generalForm.country
                    ? COUNTRY_OPTIONS.find(
                      (option) => option.value === generalForm.country
                    ) ?? null
                    : null
                }
                onChange={handleCountryChange}
                styles={selectStyles}
                isSearchable
                isDisabled={generalInitialLoading}
              />
              {generalErrors.country && (
                <p className="mt-1 text-xs text-red-500">
                  {generalErrors.country}
                </p>
              )}
              {generalForm.currency && (
                <p
                  className="mt-2 text-sm text-[#64748B]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {generalForm.currency}
                </p>
              )}
            </div>

            {/* Financial Year Period */}
            <div className="flex-1 flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Financial year period
              </label>
              <div className="flex items-center gap-3">
                <CustomDateInput
                  value={generalForm.fromDate}
                  onChange={(e) =>
                    handleGeneralInputChange("fromDate", e.target.value)
                  }
                  className={`w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[14px] text-[#1E293B] border border-transparent focus:border-[#4F46E5] transition-colors outline-none ${generalInitialLoading ? "animate-pulse" : ""
                    }`}
                  disabled={generalInitialLoading}
                />
                <span className="text-[#64748B]">to</span>
                <CustomDateInput
                  value={generalForm.toDate}
                  onChange={(e) =>
                    handleGeneralInputChange("toDate", e.target.value)
                  }
                  className={`w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[14px] text-[#1E293B] border border-transparent focus:border-[#4F46E5] transition-colors outline-none ${generalInitialLoading ? "animate-pulse" : ""
                    }`}
                  disabled={generalInitialLoading}
                />
              </div>
              {(generalErrors.fromDate ||
                generalErrors.toDate ||
                generalErrors.dateRange) && (
                  <p className="mt-1 text-xs text-red-500">
                    {generalErrors.dateRange ||
                      generalErrors.fromDate ||
                      generalErrors.toDate}
                  </p>
                )}
            </div>
          </div>

          {/* Accounts Section */}
          {DEMO_MODE && <div className="flex flex-col gap-6 md:flex-row md:gap-[129px]">
            <div className="flex-1 flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Accounts
              </label>
              <Select
                options={[
                  ...bankAccounts.map((acc) => ({
                    value: acc.id,
                    label: `${acc.accountName} (${acc.bankName})`,
                  })),
                  { value: "add_new", label: "+ Add New Account" },
                ]}
                placeholder="Select account"
                value={
                  generalForm.bankAccountId
                    ? {
                      value: generalForm.bankAccountId,
                      label:
                        bankAccounts.find(
                          (acc) => acc.id === generalForm.bankAccountId
                        )?.accountName ?? "Selected Account",
                    }
                    : null
                }
                onChange={handleAccountChange}
                styles={selectStyles}
                isDisabled={generalInitialLoading}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                {...({ inputProps: { autoComplete: 'off', 'data-lpignore': 'true' } } as any)}
              />
            </div>
            <div className="flex-1" />
          </div>}

          {/* Negative Stock Toggle Row */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                handleGeneralInputChange(
                  "stopSaleOnNegativeStock",
                  !generalForm.stopSaleOnNegativeStock
                )
              }
              className="flex items-center gap-3 w-max"
              disabled={generalInitialLoading}
            >
              <div
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${generalForm.stopSaleOnNegativeStock
                  ? "bg-[#4F46E5]"
                  : "bg-[#E5E5E5]"
                  }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${generalForm.stopSaleOnNegativeStock
                    ? "translate-x-5"
                    : "translate-x-1"
                    }`}
                />
              </div>
              <div className="flex flex-col items-left">
                <span
                  className="text-[14px] text-left font-medium text-[#0F172A]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  Stop Sale on Negative Stock
                </span>
                <span
                  className="text-[12px] text-left text-[#94A3B8]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  Kindly turn on if you need a sales person field in the sales.
                </span>
              </div>
            </button>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveGeneral}
              disabled={generalLoading || !generalDirty}
              className={`px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition ${generalLoading || !generalDirty
                ? "opacity-70 cursor-not-allowed"
                : ""
                }`}
              style={{ fontFamily: "DM Sans" }}
            >
              {generalLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </section>

        {/* Password Update Card */}
        <section className="w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-8">
          <h2
            className="text-xl font-bold text-[#0F172A]"
            style={{ fontFamily: "DM Sans" }}
          >
            Password Update
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Current Password */}
            <div className="flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    handlePasswordInputChange("currentPassword", e.target.value)
                  }
                  placeholder="Enter your current password"
                  autoComplete="new-password"
                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] border border-transparent focus:border-[#4F46E5] transition-colors outline-none"
                  style={{ fontFamily: "DM Sans" }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-[#8F8F8F]"
                >
                  {showCurrent ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <p className="mt-1 text-xs text-red-500">
                  {passwordErrors.currentPassword}
                </p>
              )}
            </div>

            {/* New Password */}
            <div className="flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    handlePasswordInputChange("newPassword", e.target.value)
                  }
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] border border-transparent focus:border-[#4F46E5] transition-colors outline-none"
                  style={{ fontFamily: "DM Sans" }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-[#8F8F8F]"
                >
                  {showNew ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordErrors.newPassword && (
                <p className="mt-1 text-xs text-red-500">
                  {passwordErrors.newPassword}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    handlePasswordInputChange("confirmPassword", e.target.value)
                  }
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] border border-transparent focus:border-[#4F46E5] transition-colors outline-none"
                  style={{ fontFamily: "DM Sans" }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-[#8F8F8F]"
                >
                  {showConfirm ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-500">
                  {passwordErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSavePassword}
              disabled={passwordLoading || !passwordDirty}
              className={`px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition ${passwordLoading || !passwordDirty
                ? "opacity-70 cursor-not-allowed"
                : ""
                }`}
              style={{ fontFamily: "DM Sans" }}
            >
              {passwordLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>

          {passwordMessage && (
            <p
              className="mt-2 text-sm text-[#1E293B]"
              style={{ fontFamily: "DM Sans" }}
            >
              {passwordMessage}
            </p>
          )}
        </section>
      </div>

      {/* General settings toast */}
      {generalToast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md border text-sm ${generalToast.type === "error"
            ? "bg-red-50 border-red-200 text-red-800"
            : "bg-green-50 border-green-200 text-green-800"
            }`}
          style={{
            fontFamily: "DM Sans, sans-serif",
            maxWidth: "400px",
            minWidth: "280px",
          }}
        >
          <p className="flex-1">{generalToast.message}</p>
        </div>
      )}

      <AddBankAccountModal
        isOpen={isAddAccountModalOpen}
        onClose={() => setIsAddAccountModalOpen(false)}
        onSuccess={async (newId) => {
          await fetchAccounts();
          handleGeneralInputChange("bankAccountId", newId);
          setIsAddAccountModalOpen(false);
        }}
      />
    </DashboardLayout>
  );
}
