"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { ChevronDown, Check, X, Trash2 } from "lucide-react";

export default function ServiceOptionsPage() {
  const [serviceName, setServiceName] = useState("");
  const [hsnCode1, setHsnCode1] = useState("");
  const [serviceCode, setServiceCode] = useState("");
  const [hsnCode2, setHsnCode2] = useState("");
  const [serviceCharge, setServiceCharge] = useState("");
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [taxPercent, setTaxPercent] = useState("");
  const [serviceDiscount, setServiceDiscount] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  
  // Added services data (will be populated from API or form submission)
  const [addedServices, setAddedServices] = useState([
    { id: 1, hsnCode: "HSN039290392", serviceName: "Phone Service", price: 2000, gstPercent: 5, serviceCode: "SC001", hsnCode2: "HSN002", serviceCharge: "2000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
    { id: 2, hsnCode: "HSN039290392", serviceName: "Eye Optics", price: 1000, gstPercent: 5, serviceCode: "SC002", hsnCode2: "HSN003", serviceCharge: "1000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
    { id: 3, hsnCode: "HSN039290392", serviceName: "Furniture Fix", price: 1000, gstPercent: 5, serviceCode: "SC003", hsnCode2: "HSN004", serviceCharge: "1000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
    { id: 4, hsnCode: "HSN039290392", serviceName: "Phone Service", price: 2000, gstPercent: 5, serviceCode: "SC004", hsnCode2: "HSN005", serviceCharge: "2000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
    { id: 5, hsnCode: "HSN039290392", serviceName: "Eye Optics", price: 1000, gstPercent: 5, serviceCode: "SC005", hsnCode2: "HSN006", serviceCharge: "1000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
    { id: 6, hsnCode: "HSN039290392", serviceName: "Furniture Fix", price: 1000, gstPercent: 5, serviceCode: "SC006", hsnCode2: "HSN007", serviceCharge: "1000", taxInclusive: false, taxPercent: "5", serviceDiscount: "0", discountType: "percent" as "percent" | "amount" },
  ]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<typeof addedServices[0] | null>(null);
  
  // Edit form state
  const [editServiceName, setEditServiceName] = useState("");
  const [editHsnCode1, setEditHsnCode1] = useState("");
  const [editServiceCode, setEditServiceCode] = useState("");
  const [editHsnCode2, setEditHsnCode2] = useState("");
  const [editServiceCharge, setEditServiceCharge] = useState("");
  const [editTaxInclusive, setEditTaxInclusive] = useState(false);
  const [editTaxPercent, setEditTaxPercent] = useState("");
  const [editServiceDiscount, setEditServiceDiscount] = useState("");
  const [editDiscountType, setEditDiscountType] = useState<"percent" | "amount">("percent");

  const handleCancel = () => {
    window.history.back();
  };

  const handleSaveAndSubmit = () => {
    // TODO: Implement save functionality
    console.log("Saving service options...", {
      serviceName,
      hsnCode1,
      serviceCode,
      hsnCode2,
      serviceCharge,
      taxInclusive,
      taxPercent,
      serviceDiscount,
      discountType,
    });
    alert("Service options saved successfully!");
  };

  // Modal handlers
  const handleCardClick = (service: typeof addedServices[0]) => {
    setSelectedService(service);
    setEditServiceName(service.serviceName);
    setEditHsnCode1(service.hsnCode);
    setEditServiceCode(service.serviceCode);
    setEditHsnCode2(service.hsnCode2);
    setEditServiceCharge(service.serviceCharge);
    setEditTaxInclusive(service.taxInclusive);
    setEditTaxPercent(service.taxPercent);
    setEditServiceDiscount(service.serviceDiscount);
    setEditDiscountType(service.discountType);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedService(null);
  };

  const handleSaveEdit = () => {
    if (!selectedService) return;
    
    setAddedServices((prev) =>
      prev.map((service) =>
        service.id === selectedService.id
          ? {
              ...service,
              serviceName: editServiceName,
              hsnCode: editHsnCode1,
              serviceCode: editServiceCode,
              hsnCode2: editHsnCode2,
              serviceCharge: editServiceCharge,
              taxInclusive: editTaxInclusive,
              taxPercent: editTaxPercent,
              serviceDiscount: editServiceDiscount,
              discountType: editDiscountType,
              price: parseFloat(editServiceCharge) || 0,
              gstPercent: parseFloat(editTaxPercent) || 0,
            }
          : service
      )
    );
    handleCloseModal();
  };

  const handleDeleteService = () => {
    if (!selectedService) return;
    
    if (confirm("Are you sure you want to delete this service?")) {
      setAddedServices((prev) => prev.filter((service) => service.id !== selectedService.id));
      handleCloseModal();
    }
  };

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isModalOpen) {
        setIsModalOpen(false);
        setSelectedService(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isModalOpen]);

  return (
    <DashboardLayout>
      <DashboardHeader />
      
      <div className="pb-12">

      {/* Breadcrumb */}
      <nav className="mb-0 text-sm" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[#64748B]" style={{ fontFamily: "DM Sans" }}>
          <li>
            <Link href="/dashboard/settings" className="hover:text-[#4F46E5] transition-colors">
              Settings
            </Link>
          </li>
          <li className="text-[#94A3B8]">/</li>
          <li className="text-[#1E293B] font-medium">Service Option</li>
        </ol>
      </nav>

      {/* Page Title */}
      <h2
        className="mt-6 mb-8 text-[#1E293B]"
        style={{
          fontFamily: "DM Sans",
          fontWeight: 700,
          fontSize: "24px",
          lineHeight: "24px",
          letterSpacing: "-0.02em",
        }}
      >
        Service Option
      </h2>

      {/* Main Form Card */}
      <div className="w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-8">
        {/* First Row */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-[129px]">
            {/* Service Name */}
            <div className="flex flex-col gap-1 flex-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Service Name
              </label>
              <input
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="Enter service name"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
            </div>

            {/* HSN Code 1 */}
            <div className="flex flex-col gap-1 flex-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                HSN Code
              </label>
              <input
                type="text"
                value={hsnCode1}
                onChange={(e) => setHsnCode1(e.target.value)}
                placeholder="Enter HSN Code"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
            </div>
          </div>
        </div>

        {/* Second Row */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-[129px]">
            {/* Service Code */}
            <div className="flex flex-col gap-1 flex-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Service Code
              </label>
              <input
                type="text"
                value={serviceCode}
                onChange={(e) => setServiceCode(e.target.value)}
                placeholder="Enter service code"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
            </div>

            {/* HSN Code 2 */}
            <div className="flex flex-col gap-1 flex-1">
              <label
                className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                HSN Code
              </label>
              <input
                type="text"
                value={hsnCode2}
                onChange={(e) => setHsnCode2(e.target.value)}
                placeholder="Enter service name"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
            </div>
          </div>
        </div>

        {/* Third Row - Service Charge with Tax Inclusive */}
        <div className="flex items-end gap-[128px]">
          <div className="flex flex-col gap-1">
            <label
              className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans" }}
            >
              Service Charge
            </label>
            <div className="flex items-center gap-4">
              <input
                type="text"
                value={serviceCharge}
                onChange={(e) => setServiceCharge(e.target.value)}
                placeholder="Enter sale price"
                className="w-[299px] h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
              <div className="flex items-center gap-2 h-12">
                <button
                  type="button"
                  onClick={() => setTaxInclusive((prev) => !prev)}
                  className="flex items-center justify-center"
                >
                  <span
                    className={`flex items-center justify-center w-7 h-7 rounded border ${
                      taxInclusive
                        ? "bg-[#4F46E5] border-[#4F46E5]"
                        : "bg-white border-[#E0E0E0]"
                    }`}
                  >
                    {taxInclusive && <Check className="w-4 h-4 text-white" />}
                  </span>
                </button>
                <span
                  className="text-[16px] font-medium text-[#2B3674] leading-6 tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  Tax inclusive
                </span>
              </div>
            </div>
          </div>

          {/* Tax Percent */}
          <div className="flex flex-col gap-1 flex-1">
            <label
              className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans" }}
            >
              Tax Percent
            </label>
            <div className="relative">
              <input
                type="text"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                placeholder="Select the service tax margin"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
                readOnly
              />
              <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Fourth Row - Service Discount with %/₹ toggle and Action Buttons */}
        <div className="flex items-end justify-between gap-[129px]">
          <div className="flex flex-col gap-1 flex-1">
            <label
              className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans" }}
            >
              Service Discount
            </label>
            <div className="relative">
              <input
                type="text"
                value={serviceDiscount}
                onChange={(e) => setServiceDiscount(e.target.value)}
                placeholder="Enter service discount"
                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-[80px] text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                style={{ fontFamily: "DM Sans" }}
              />
              {/* Discount Type Selector */}
              <div className="absolute right-[2px] top-[5px] flex items-center h-[39px]">
                <button
                  type="button"
                  onClick={() => setDiscountType("percent")}
                  className={`h-[36px] w-[38px] flex items-center justify-center text-[16px] font-semibold tracking-[-0.02em] transition-colors ${
                    discountType === "percent"
                      ? "bg-[#1E293B] text-[#F6F7FB] rounded-l-[10px]"
                      : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8] border-r border-[#F6F7FB]"
                  }`}
                  style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType("amount")}
                  className={`h-[36px] w-[38px] flex items-center justify-center text-[16px] font-normal transition-colors rounded-r-[10px] ${
                    discountType === "amount"
                      ? "bg-[#1E293B] text-[#F6F7FB]"
                      : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8]"
                  }`}
                  style={{ fontFamily: "Inter", lineHeight: "1.21em" }}
                >
                  ₹
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleCancel}
              className="px-8 h-11 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
              style={{ fontFamily: "DM Sans" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAndSubmit}
              className="px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition"
              style={{ fontFamily: "DM Sans" }}
            >
              Save and Submit
            </button>
          </div>
        </div>
      </div>

      {/* Added Services Section */}
      <div className="w-full flex flex-col gap-6 mt-8">
        {/* Section Title */}
        <h3
          className="text-[18px] font-semibold text-[#000000] leading-[16px] tracking-[-0.02em]"
          style={{ fontFamily: "DM Sans" }}
        >
          Added Services
        </h3>

        {/* Service Cards Grid */}
        <div className="flex flex-col gap-8">
          {/* First Row */}
          <div className="flex items-center gap-8 flex-wrap">
            {addedServices.slice(0, 3).map((service, index) => (
              <div
                key={service.id}
                onClick={() => handleCardClick(service)}
                className="bg-white rounded-2xl px-9 py-4 flex items-center gap-6 cursor-pointer hover:shadow-md transition-shadow"
              >
                {/* Icon with Number */}
                <div className="relative w-[67.88px] h-[67.88px] flex-shrink-0">
                  <div className="absolute inset-0 bg-[#EEF2FF] rounded-full"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span
                      className="text-[36px] font-bold text-[#4F46E5] leading-[20px] tracking-[-0.02em]"
                      style={{ fontFamily: "Sen" }}
                    >
                      {index + 1}
                    </span>
                  </div>
                </div>

                {/* Service Details */}
                <div className="flex flex-col gap-0 min-w-[162px]">
                  <div className="flex flex-col gap-0">
                    <span
                      className="text-[14px] font-medium text-[#64748B] leading-[24px] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      {service.hsnCode}
                    </span>
                    <span
                      className="text-[24px] font-semibold text-[#1E293B] leading-[32px] tracking-[-0.02em]"
                      style={{ fontFamily: "Inter" }}
                    >
                      {service.serviceName}
                    </span>
                  </div>
                  <span
                    className="text-[12px] font-medium text-[#94A3B8] leading-[24px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Rs. {service.price.toLocaleString()} + {service.gstPercent} % GST
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Second Row */}
          <div className="flex items-center gap-8 flex-wrap">
            {addedServices.slice(3, 6).map((service, index) => (
              <div
                key={service.id}
                onClick={() => handleCardClick(service)}
                className="bg-white rounded-2xl px-9 py-4 flex items-center gap-6 cursor-pointer hover:shadow-md transition-shadow"
              >
                {/* Icon with Number */}
                <div className="relative w-[67.88px] h-[67.88px] flex-shrink-0">
                  <div className="absolute inset-0 bg-[#EEF2FF] rounded-full"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span
                      className="text-[36px] font-bold text-[#4F46E5] leading-[20px] tracking-[-0.02em]"
                      style={{ fontFamily: "Sen" }}
                    >
                      {index + 4}
                    </span>
                  </div>
                </div>

                {/* Service Details */}
                <div className="flex flex-col gap-0 min-w-[162px]">
                  <div className="flex flex-col gap-0">
                    <span
                      className="text-[14px] font-medium text-[#64748B] leading-[24px] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      {service.hsnCode}
                    </span>
                    <span
                      className="text-[24px] font-semibold text-[#1E293B] leading-[32px] tracking-[-0.02em]"
                      style={{ fontFamily: "Inter" }}
                    >
                      {service.serviceName}
                    </span>
                  </div>
                  <span
                    className="text-[12px] font-medium text-[#94A3B8] leading-[24px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Rs. {service.price.toLocaleString()} + {service.gstPercent} % GST
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Service Modal */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
        >
          <div className="bg-white rounded-2xl border border-[#EEF0F4] w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-8 py-6 flex items-center justify-between rounded-t-[20px]">
              <h3
                className="text-[24px] font-bold text-[#1E293B] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Edit Service
              </h3>
              <button
                onClick={handleCloseModal}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-6 h-6 text-[#64748B]" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-8 flex flex-col gap-8">
              {/* First Row */}
              <div className="flex items-center gap-[129px]">
                {/* Service Name */}
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Service Name
                  </label>
                  <input
                    type="text"
                    value={editServiceName}
                    onChange={(e) => setEditServiceName(e.target.value)}
                    placeholder="Enter service name"
                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    style={{ fontFamily: "DM Sans" }}
                  />
                </div>

                {/* HSN Code 1 */}
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={editHsnCode1}
                    onChange={(e) => setEditHsnCode1(e.target.value)}
                    placeholder="Enter HSN Code"
                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    style={{ fontFamily: "DM Sans" }}
                  />
                </div>
              </div>

              {/* Second Row */}
              <div className="flex items-center gap-[129px]">
                {/* Service Code */}
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Service Code
                  </label>
                  <input
                    type="text"
                    value={editServiceCode}
                    onChange={(e) => setEditServiceCode(e.target.value)}
                    placeholder="Enter service code"
                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    style={{ fontFamily: "DM Sans" }}
                  />
                </div>

                {/* HSN Code 2 */}
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={editHsnCode2}
                    onChange={(e) => setEditHsnCode2(e.target.value)}
                    placeholder="Enter HSN Code"
                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    style={{ fontFamily: "DM Sans" }}
                  />
                </div>
              </div>

              {/* Third Row - Service Charge with Tax Inclusive */}
              <div className="flex items-end gap-[128px]">
                <div className="flex flex-col gap-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Service Charge
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="text"
                      value={editServiceCharge}
                      onChange={(e) => setEditServiceCharge(e.target.value)}
                      placeholder="Enter sale price"
                      className="w-[299px] h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                      style={{ fontFamily: "DM Sans" }}
                    />
                    <div className="flex items-center gap-2 h-12">
                      <button
                        type="button"
                        onClick={() => setEditTaxInclusive((prev) => !prev)}
                        className="flex items-center justify-center"
                      >
                        <span
                          className={`flex items-center justify-center w-7 h-7 rounded border ${
                            editTaxInclusive
                              ? "bg-[#4F46E5] border-[#4F46E5]"
                              : "bg-white border-[#E0E0E0]"
                          }`}
                        >
                          {editTaxInclusive && <Check className="w-4 h-4 text-white" />}
                        </span>
                      </button>
                      <span
                        className="text-[16px] font-medium text-[#2B3674] leading-6 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Tax inclusive
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tax Percent */}
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Tax Percent
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={editTaxPercent}
                      onChange={(e) => setEditTaxPercent(e.target.value)}
                      placeholder="Select the service tax margin"
                      className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                      style={{ fontFamily: "DM Sans" }}
                    />
                    <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Fourth Row - Service Discount */}
              <div className="flex items-end gap-[129px]">
                <div className="flex flex-col gap-1 flex-1">
                  <label
                    className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Service Discount
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={editServiceDiscount}
                      onChange={(e) => setEditServiceDiscount(e.target.value)}
                      placeholder="Enter service discount"
                      className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-[80px] text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                      style={{ fontFamily: "DM Sans" }}
                    />
                    {/* Discount Type Selector */}
                    <div className="absolute right-[2px] top-[5px] flex items-center h-[39px]">
                      <button
                        type="button"
                        onClick={() => setEditDiscountType("percent")}
                        className={`h-[36px] w-[38px] flex items-center justify-center text-[16px] font-semibold tracking-[-0.02em] transition-colors ${
                          editDiscountType === "percent"
                            ? "bg-[#1E293B] text-[#F6F7FB] rounded-l-[10px]"
                            : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8] border-r border-[#F6F7FB]"
                        }`}
                        style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditDiscountType("amount")}
                        className={`h-[36px] w-[38px] flex items-center justify-center text-[16px] font-normal transition-colors rounded-r-[10px] ${
                          editDiscountType === "amount"
                            ? "bg-[#1E293B] text-[#F6F7FB]"
                            : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8]"
                        }`}
                        style={{ fontFamily: "Inter", lineHeight: "1.21em" }}
                      >
                        ₹
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleDeleteService}
                  className="px-6 h-11 rounded-[27px] bg-[#FEE2E2] text-[#DC2626] font-semibold tracking-[-0.02em] hover:bg-[#FECACA] transition-colors flex items-center gap-2"
                  style={{ fontFamily: "DM Sans" }}
                >
                  <Trash2 className="w-5 h-5" />
                  Delete Service
                </button>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-8 h-11 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
}

