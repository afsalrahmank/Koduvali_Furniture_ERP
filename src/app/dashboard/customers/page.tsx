"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import ShimmerLoader from "@/app/dashboard/components/ShimmerLoader";
import {
  CustomersTable,
  CustomersSearchBar,
  CustomerReport,
  DeleteConfirmationModal,
} from "./components";
import type {
  CustomerRecord,
  CustomerApiResponse,
} from "./types/customerTypes";
import { getCustomers, deleteCustomer } from "./services/customerApi";
import { useAuthContext } from "@/context/AuthContext";
import StatusModal from "@/components/StatusModal";
import { SimplePagination } from "@/app/dashboard/sale/invoice/components/SimplePagination";

export default function CustomersPage() {
  const { isInitialized } = useAuthContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerRecord | null>(null);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerToDelete, setCustomerToDelete] =
    useState<CustomerRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    type: "success" | "error";
    message: string;
  }>({
    isOpen: false,
    type: "success",
    message: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  }>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  // Fetch customers with filters and pagination
  const loadCustomers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await getCustomers({
        search: searchQuery || undefined,
        page: currentPage,
        limit: itemsPerPage,
      });

      // Safely handle cases where the API might not return pagination metadata as expected
      const safeData = Array.isArray(response.data) ? response.data : [];
      const safePagination = response.pagination ?? {
        page: currentPage,
        limit: itemsPerPage,
        total: safeData.length,
        totalPages: 1,
      };

      // Transform API response to match table format
      const transformedData: CustomerRecord[] = safeData.map(
        (customer: CustomerApiResponse) => {
          // Format currency amounts
          const formatCurrency = (amount: number | undefined): string => {
            const value = parseFloat(String(amount || 0));
            return `₹ ${value.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`;
          };

          // Format date
          const formatDate = (
            dateString: string | null | undefined
          ): string => {
            if (!dateString) return "N/A";
            try {
              const date = new Date(dateString);
              return date.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
            } catch {
              return "N/A";
            }
          };

          return {
            id: customer.id,
            customerId: customer.customerCode,
            customerName: customer.customerName,
            phone: [customer.phoneNumber, customer.phoneNumber2].filter(Boolean).join(" / ") || "N/A",
            purchaseCount: customer.numberOfPurchases || 0,
            totalPurchaseAmount: formatCurrency(customer.totalPurchaseAmount),
            lastPurchaseAmount: formatCurrency(customer.lastPurchaseAmount),
            lastPurchaseDate: formatDate(customer.lastPurchaseDate),
          };
        }
      );

      setCustomers(transformedData);
      setPagination(safePagination);
    } catch (err) {
      console.error("Error fetching customers:", err);
      setError(err instanceof Error ? err.message : "Failed to load customers");
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, currentPage, itemsPerPage]);

  // Fetch customers when filters, search, or page changes
  useEffect(() => {
    if (!isInitialized) return;
    loadCustomers();
  }, [loadCustomers, isInitialized]);

  // Reset to page 1 when filters, search, or itemsPerPage changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, itemsPerPage]);

  const handleReportClick = (customer: CustomerRecord) => {
    setSelectedCustomer(customer);
  };

  const handleBackToTable = () => {
    setSelectedCustomer(null);
  };

  const handleDeleteClick = (customer: CustomerRecord) => {
    setCustomerToDelete(customer);
  };

  const handleDeleteCancel = () => {
    setCustomerToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!customerToDelete) return;

    try {
      setDeleteLoading(true);
      await deleteCustomer(customerToDelete.id);

      // Refresh the customer list
      await loadCustomers();

      // Show success message
      setStatusModal({
        isOpen: true,
        type: "success",
        message: `Customer "${customerToDelete.customerName}" has been deleted successfully.`,
      });

      // Close confirmation modal
      setCustomerToDelete(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete customer";

      // Show error message
      setStatusModal({
        isOpen: true,
        type: "error",
        message: errorMessage,
      });

      console.error("Error deleting customer:", err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setCurrentPage(1); // Reset to first page when changing rows per page
  };

  const handleStatusModalClose = () => {
    setStatusModal({ isOpen: false, type: "success", message: "" });
  };

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        {/* Title / Customer Name Header */}
        <div className="flex items-center justify-between">
          {selectedCustomer ? (
            <div className="flex items-center gap-4">
              <h2 className="text-[24px] font-bold text-[#1E293B] leading-6 tracking-[-0.02em]">
                {selectedCustomer.customerName}
              </h2>
              <div className="w-5 h-5">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10 6.66667V10M10 13.3333H10.0083M18.3333 10C18.3333 14.6024 14.6024 18.3333 10 18.3333C5.39763 18.3333 1.66667 14.6024 1.66667 10C1.66667 5.39763 5.39763 1.66667 10 1.66667C14.6024 1.66667 18.3333 5.39763 18.3333 10Z"
                    stroke="#1E293B"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <h2 className="text-[26px] font-bold text-[#0F172A]">
                Customers {!isLoading && <span>({pagination.total})</span>}
              </h2>
            </div>
          )}
          {selectedCustomer && (
            <button
              onClick={handleBackToTable}
              className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#4F46E5]/90 transition-colors"
            >
              <ArrowLeft size={18} />
              Go back
            </button>
          )}
        </div>

        {/* Customers Table Card */}
        <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <div className="relative min-h-[400px]">
            {selectedCustomer ? (
              <div
                key="report"
                className="flex flex-col gap-6 animate-fade-in-slide-right"
              >
                <CustomerReport
                  customerId={selectedCustomer.id}
                  customerName={selectedCustomer.customerName}
                />
              </div>
            ) : (
              <div
                key="table"
                className="flex flex-col gap-6 animate-fade-in-slide-left"
              >
                <CustomersSearchBar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  placeholder="Search by customer ID, name or phone"
                />

                <div className="flex flex-col gap-6 overflow-x-auto">
                  <div className="flex flex-col gap-6 w-full">
                    {isLoading ? (
                      <div className="flex flex-col gap-6">
                        {/* Header skeleton */}
                        <div className="grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] grid-cols-[0.9fr_1.3fr_1fr_1.1fr_1.1fr_1.1fr_0.8fr]">
                          {[...Array(7)].map((_, idx) => (
                            <ShimmerLoader
                              key={idx}
                              height={16}
                              className="h-4"
                            />
                          ))}
                        </div>
                        <div className="h-px w-full border-b border-[#E9EDF7]" />
                        {/* Rows skeleton */}
                        <div className="flex flex-col gap-6">
                          {[...Array(itemsPerPage)].map((_, rowIdx) => (
                            <div
                              key={rowIdx}
                              className="border-b border-[#F3F4F6] pb-4"
                            >
                              <div className="grid w-full items-center gap-6 text-[14px] grid-cols-[0.9fr_1.3fr_1fr_1.1fr_1.1fr_1.1fr_0.8fr]">
                                <ShimmerLoader height={20} className="h-5" />
                                <div className="flex flex-col gap-2">
                                  <ShimmerLoader height={18} className="h-4" />
                                  <ShimmerLoader
                                    height={14}
                                    className="h-3 w-24"
                                  />
                                </div>
                                <ShimmerLoader height={18} className="h-4" />
                                <ShimmerLoader height={18} className="h-4" />
                                <ShimmerLoader height={18} className="h-4" />
                                <ShimmerLoader height={18} className="h-4" />
                                <div className="flex items-center justify-end gap-3">
                                  {[...Array(3)].map((_, iconIdx) => (
                                    <ShimmerLoader
                                      key={iconIdx}
                                      height={18}
                                      width={18}
                                      className="h-4 w-4"
                                      rounded
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : error ? (
                      <div className="rounded-[16px] border border-dashed border-red-300 py-10 text-center">
                        <p className="text-sm text-red-500 mb-4">{error}</p>
                        <button
                          onClick={() => window.location.reload()}
                          className="px-4 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA] transition-colors text-sm"
                        >
                          Retry
                        </button>
                      </div>
                    ) : (
                      <CustomersTable
                        customers={customers}
                        emptyMessage={
                          searchQuery
                            ? `No customers found for "${searchQuery}".`
                            : "No customers available."
                        }
                        onReportClick={handleReportClick}
                        onDeleteClick={handleDeleteClick}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* Simple Pagination - Top Right */}
          <SimplePagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            rowsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            hasNextPage={pagination.hasNextPage}
            hasPreviousPage={pagination.hasPreviousPage}
          />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={customerToDelete !== null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        customerName={customerToDelete?.customerName || ""}
        loading={deleteLoading}
      />

      {/* Status Modal for Success/Error Messages */}
      <StatusModal
        isOpen={statusModal.isOpen}
        type={statusModal.type}
        message={statusModal.message}
        onClose={handleStatusModalClose}
        autoClose={statusModal.type === "success"}
        autoCloseDelay={3000}
      />
    </DashboardLayout>
  );
}
