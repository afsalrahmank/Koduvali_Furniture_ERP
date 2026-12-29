"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import {
  createCustomer,
  getCustomers,
  Customer,
} from "../customers/services/customerApi";
import {
  createVendor,
  fetchVendors,
  VendorApiItem,
} from "../vendors/services/vendorApi";

type Party = Customer | VendorApiItem;

interface AddPartyModalProps {
  partyType: "CUSTOMER" | "VENDOR";
  initialName?: string;
  initialPhone?: string;
  onClose: () => void;
  onSuccess: (party: Party, isNew: boolean) => void;
}

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$/;

const partyPhone = (party: Party) =>
  "customerCode" in party ? party.phoneNumber : party.contactNumber;
const partyCode = (party: Party) =>
  "customerCode" in party ? party.customerCode : party.vendorCode;
const partyName = (party: Party) =>
  "customerCode" in party ? party.customerName : party.vendorName;

const generateCode = (name: string, fallback: string) => {
  const initials = name
    .toUpperCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Z]/g, "").charAt(0))
    .join("")
    .slice(0, 4);
  return `${initials || fallback}${Date.now().toString().slice(-6)}`;
};

const inputClass =
  "h-11 w-full rounded-xl bg-[rgba(217,217,217,0.16)] px-4 text-[15px] text-[#1E293B] outline-none placeholder:text-[#94A3B8] focus:ring-2 focus:ring-[#4F46E5]/30";
const labelClass = "flex flex-col gap-2 text-sm font-semibold text-[#0F172A]";

/** Adds a customer or vendor without leaving the payment form. */
export const AddPartyModal: React.FC<AddPartyModalProps> = ({
  partyType,
  initialName = "",
  initialPhone = "",
  onClose,
  onSuccess,
}) => {
  const isCustomer = partyType === "CUSTOMER";
  const label = isCustomer ? "Customer" : "Vendor";

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [gstin, setGstin] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [existing, setExisting] = useState<Party | null>(null);

  const search = async (query: string): Promise<Party[]> =>
    isCustomer
      ? (await getCustomers({ search: query })).data
      : (await fetchVendors(query)).data;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setExisting(null);

    const cleanName = name.trim();
    const cleanGstin = gstin.trim();
    if (!cleanName) return setError(`${label} name is required`);
    if (phone.length !== 10)
      return setError("Phone number must be exactly 10 digits");
    if (cleanGstin && !GSTIN_PATTERN.test(cleanGstin))
      return setError("Enter a valid 15-character GSTIN");

    setIsSaving(true);
    try {
      const match = (await search(phone)).find(
        (p) => (partyPhone(p) || "").replace(/\D/g, "").slice(-10) === phone
      );
      if (match) {
        setExisting(match);
        return;
      }

      const code = generateCode(cleanName, isCustomer ? "CUST" : "VEND");
      const details = {
        ...(address.trim() && { address: address.trim() }),
        ...(city.trim() && { city: city.trim() }),
        ...(cleanGstin && { gstin: cleanGstin }),
        isActive: true,
      };
      let created: Party | undefined = isCustomer
        ? await createCustomer({
            customerCode: code,
            customerName: cleanName,
            phoneNumber: phone,
            ...details,
          })
        : await createVendor({
            vendorCode: code,
            vendorName: cleanName,
            contactNumber: phone,
            ...details,
          });

      // The backend can answer a create with an empty body, so look the party up.
      if (!created?.id) {
        created = (await search(phone)).find((p) => partyCode(p) === code);
      }
      if (!created) {
        throw new Error(
          `${label} was added but could not be loaded. Search for it by phone number.`
        );
      }
      onSuccess(created, true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to add ${label.toLowerCase()}`
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={`Add new ${label.toLowerCase()}`}
        className="flex max-h-[90vh] w-full max-w-[560px] flex-col gap-5 overflow-y-auto rounded-2xl bg-white p-8 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1E293B]">Add New {label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#94A3B8] hover:text-[#1E293B]"
          >
            <X size={22} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            {label} Name *
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Phone Number *
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                setExisting(null);
              }}
              placeholder="10-digit number"
              className={inputClass}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Address
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Building, street, place (optional)"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            City
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            GSTIN
            <input
              value={gstin}
              onChange={(e) =>
                setGstin(e.target.value.toUpperCase().slice(0, 15))
              }
              placeholder="Optional"
              className={inputClass}
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-[#DC2626]">
            {error}
          </p>
        )}
        {existing && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-xl bg-[#EEF2FF] px-4 py-3 text-sm text-[#1E293B]"
          >
            <span>
              This number already belongs to <b>{partyName(existing)}</b> (
              {partyCode(existing)}).
            </span>
            <button
              type="button"
              onClick={() => onSuccess(existing, false)}
              className="whitespace-nowrap font-semibold text-[#4F46E5] hover:text-[#4338CA]"
            >
              Use this {label.toLowerCase()}
            </button>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-[#F1F5F9] px-6 font-semibold text-[#64748B] hover:bg-[#E2E8F0]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="h-11 rounded-xl bg-[#4F46E5] px-6 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSaving ? "Adding..." : `Add ${label}`}
          </button>
        </div>
      </form>
    </div>
  );
};
