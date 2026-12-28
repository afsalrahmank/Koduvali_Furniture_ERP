"use client";

import React from "react";
import Image from "next/image";
import { Banknote, CreditCard } from "lucide-react";
import { RoleFormData } from "../types/roleTypes";
import { PermissionDefinition } from "../types/apiTypes";

type PermissionOption = {
  id: string;
  label: string;
};

type PermissionGroup = {
  id: string;
  name: string;
  permissions: PermissionOption[];
};

type MenuCategory = {
  id: string;
  name: string;
  icon: string;
};

type Props = {
  formData: RoleFormData;
  permissionDefinitions: PermissionDefinition[];
  isLoadingPermissions: boolean;
  onPermissionToggle: (permissionId: string) => void;
};

const CATEGORY_ICON_MAP: Record<string, string> = {
  sales: "/SaleIcon.svg",
  purchase: "/PurchaseIcon.svg",
  reports: "/ReportsIcon.svg",
  credit: "/CreditIcon.svg",
  stock: "/StockIcon.svg",
  hrm: "/AttendanceIcon.svg",
  tax: "/TaxIcon.svg",
  expenses: "/TotalExpenseIcon.svg",
  dashboard: "/DashboardIcon.svg",
  settings: "/settingsIcon.svg",
  marketing: "/WhatsappIcon.svg",
  inventory: "/StockIcon.svg",
  cash: "/cashPaymentIcon.svg",
  payments: "/cardPaymentIcon.svg",
};

const ACTION_ORDER = [
  "view",
  "create",
  "update",
  "delete",
  "manage",
  "edit",
  "review",
];

const toTitleCase = (value: string) =>
  value
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

const extractActionLabel = (permission: PermissionDefinition): string => {
  const segments = (permission.name || "").split(":").filter(Boolean);
  const action = segments.length > 0 ? segments[segments.length - 1] : "access";

  if (!permission.subcategory && segments.length === 2 && permission.displayName) {
    const firstWord = permission.displayName.split(" ").filter(Boolean)[0];
    return firstWord ? toTitleCase(firstWord) : toTitleCase(action);
  }

  return toTitleCase(action);
};

const actionSortValue = (label: string) => {
  const normalized = label.toLowerCase();
  const knownIndex = ACTION_ORDER.indexOf(normalized);
  return knownIndex === -1 ? ACTION_ORDER.length + 1 : knownIndex;
};

const renderCategoryIcon = (category: MenuCategory, isSelected: boolean) => {
  if (category.id === "cash") {
    return (
      <Banknote
        size={17}
        strokeWidth={2}
        color={isSelected ? "#F6F7FB" : "#64748B"}
      />
    );
  }

  if (category.id === "payments") {
    return (
      <CreditCard
        size={17}
        strokeWidth={2}
        color={isSelected ? "#F6F7FB" : "#64748B"}
      />
    );
  }

  return (
    <Image
      src={category.icon}
      alt={category.name}
      width={17}
      height={17}
      className="object-contain"
      style={{
        filter: isSelected
          ? "brightness(0) invert(1)"
          : "brightness(0) saturate(0%) invert(47%) sepia(0%) saturate(0%) hue-rotate(180deg) brightness(94%) contrast(88%)",
      }}
    />
  );
};

export default function RolePermissions({
  formData,
  permissionDefinitions,
  isLoadingPermissions,
  onPermissionToggle,
}: Props) {
  const [hoveredCategory, setHoveredCategory] = React.useState<string | null>(null);

  const menuCategories = React.useMemo<MenuCategory[]>(() => {
    const categoryKeys = Array.from(
      new Set(
        permissionDefinitions
          .map((item) => item.category)
          .filter((category): category is string => Boolean(category))
      )
    ).sort((a, b) => a.localeCompare(b));

    return categoryKeys.map((category) => ({
      id: category,
      name: toTitleCase(category),
      icon: CATEGORY_ICON_MAP[category] || "/settingsIcon.svg",
    }));
  }, [permissionDefinitions]);

  const [selectedMenuCategory, setSelectedMenuCategory] = React.useState<string>("");

  React.useEffect(() => {
    if (menuCategories.length === 0) {
      if (selectedMenuCategory !== "") {
        setSelectedMenuCategory("");
      }
      return;
    }

    const hasSelection = menuCategories.some(
      (category) => category.id === selectedMenuCategory
    );

    if (!hasSelection) {
      setSelectedMenuCategory(menuCategories[0].id);
    }
  }, [menuCategories, selectedMenuCategory]);

  const groupedPermissions = React.useMemo<PermissionGroup[]>(() => {
    if (!selectedMenuCategory) {
      return [];
    }

    const filtered = permissionDefinitions.filter(
      (item) => item.category === selectedMenuCategory
    );

    const groupMap = new Map<string, PermissionGroup>();

    filtered.forEach((permission) => {
      const subcategoryKey = permission.subcategory || "general";
      if (!groupMap.has(subcategoryKey)) {
        groupMap.set(subcategoryKey, {
          id: subcategoryKey,
          name:
            subcategoryKey === "general"
              ? toTitleCase(selectedMenuCategory)
              : toTitleCase(subcategoryKey),
          permissions: [],
        });
      }

      groupMap.get(subcategoryKey)?.permissions.push({
        id: permission.id,
        label: extractActionLabel(permission),
      });
    });

    return Array.from(groupMap.values())
      .map((group) => ({
        ...group,
        permissions: group.permissions.sort((a, b) => {
          const sortA = actionSortValue(a.label);
          const sortB = actionSortValue(b.label);
          if (sortA !== sortB) {
            return sortA - sortB;
          }
          return a.label.localeCompare(b.label);
        }),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [permissionDefinitions, selectedMenuCategory]);

  const displayGroups = React.useMemo(
    () =>
      groupedPermissions.map((group, index) => ({
        ...group,
        name: `${index + 1}. ${group.name}`,
      })),
    [groupedPermissions]
  );

  const isPermissionChecked = (permissionId: string) => {
    return formData.permissionIds.includes(permissionId);
  };

  const areAllCategoryPermissionsChecked = (category: PermissionGroup) => {
    if (category.permissions.length === 0) {
      return false;
    }
    return category.permissions.every((permission) =>
      isPermissionChecked(permission.id)
    );
  };

  const handleSelectAll = (category: PermissionGroup) => {
    const allChecked = areAllCategoryPermissionsChecked(category);
    category.permissions.forEach((permission) => {
      const isCurrentlyChecked = isPermissionChecked(permission.id);
      if ((!allChecked && !isCurrentlyChecked) || (allChecked && isCurrentlyChecked)) {
        onPermissionToggle(permission.id);
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <h3
        className="text-[17px] font-semibold text-[#1E293B] tracking-[-0.02em]"
        style={{ fontFamily: "DM Sans", lineHeight: "30px" }}
      >
        Role Definition
      </h3>

      {isLoadingPermissions ? (
        <div
          className="text-[14px] text-[#64748B]"
          style={{ fontFamily: "DM Sans" }}
        >
          Loading permission definitions...
        </div>
      ) : menuCategories.length === 0 ? (
        <div
          className="text-[14px] text-[#64748B]"
          style={{ fontFamily: "DM Sans" }}
        >
          No permission definitions available.
        </div>
      ) : (
        <>
          {/* Mobile Tab View */}
          <div className="flex md:hidden flex-col gap-4">
            {/* Tab Buttons */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {menuCategories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedMenuCategory(category.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                    selectedMenuCategory === category.id
                      ? "bg-[#1E293B] text-[#F6F7FB]"
                      : "bg-white text-[#64748B] border border-gray-200"
                  }`}
                  style={{ fontFamily: "DM Sans" }}
                >
                  <div className="w-[17px] h-[17px] relative flex-shrink-0">
                    {renderCategoryIcon(
                      category,
                      selectedMenuCategory === category.id
                    )}
                  </div>
                  <span className="text-[14px] font-medium tracking-[-0.02em]">
                    {category.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="bg-white rounded-2xl border border-[#EEF0F4] p-4">
              <div className="flex flex-col gap-6">
                {displayGroups.map((category) => (
                  <div key={category.id} className="flex flex-col gap-4">
                    {/* Category Header */}
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[16px] font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "30px" }}
                      >
                        {category.name}
                      </span>

                      {/* Select All Checkbox - always visible on mobile */}
                      <div className="flex items-center gap-[6px]">
                        <button
                          type="button"
                          onClick={() => handleSelectAll(category)}
                          className="flex items-center justify-center transition-all cursor-pointer relative"
                          style={{
                            width: "15px",
                            height: "15px",
                            backgroundColor: areAllCategoryPermissionsChecked(category)
                              ? "#4F46E5"
                              : "#FFFFFF",
                            border: `2px solid ${
                              areAllCategoryPermissionsChecked(category)
                                ? "#4F46E5"
                                : "#D1D5DB"
                            }`,
                            borderRadius: "2.5px",
                          }}
                          aria-label={`Select all permissions for ${category.name}`}
                        >
                          {areAllCategoryPermissionsChecked(category) && (
                            <svg
                              className="absolute"
                              style={{
                                width: "12px",
                                height: "12px",
                                top: "50%",
                                left: "50%",
                                transform: "translate(-50%, -50%)",
                              }}
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M20 6L9 17L4 12"
                                stroke="white"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                        <span
                          className="text-[12px] font-medium text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
                        >
                          Select all
                        </span>
                      </div>
                    </div>

                    {/* Permissions - Grid layout on mobile */}
                    <div className="grid grid-cols-2 gap-3">
                      {category.permissions.map((permission) => (
                        <div key={permission.id} className="flex items-center gap-[6px]">
                          {/* Checkbox */}
                          <button
                            type="button"
                            onClick={() => onPermissionToggle(permission.id)}
                            className="flex items-center justify-center transition-all cursor-pointer relative"
                            style={{
                              width: "15px",
                              height: "15px",
                              backgroundColor: isPermissionChecked(permission.id)
                                ? "#4F46E5"
                                : "#FFFFFF",
                              border: `2px solid ${
                                isPermissionChecked(permission.id)
                                  ? "#4F46E5"
                                  : "#D1D5DB"
                              }`,
                              borderRadius: "2.5px",
                            }}
                            aria-label={`Toggle ${permission.label} permission for ${category.name}`}
                          >
                            {isPermissionChecked(permission.id) && (
                              <svg
                                className="absolute"
                                style={{
                                  width: "12px",
                                  height: "12px",
                                  top: "50%",
                                  left: "50%",
                                  transform: "translate(-50%, -50%)",
                                }}
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M20 6L9 17L4 12"
                                  stroke="white"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </button>

                          {/* Permission Label */}
                          <span
                            className="text-[14px] font-medium text-[#1E293B] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
                          >
                            {permission.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Divider Line - Dashed */}
                    <div className="w-full mt-2" style={{ height: "0.3px" }}>
                      <svg width="100%" height="1" style={{ display: "block" }}>
                        <line
                          x1="0"
                          y1="0"
                          x2="100%"
                          y2="0"
                          stroke="#94A3B8"
                          strokeWidth="0.3"
                          strokeDasharray="8 8"
                          opacity="1"
                        />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Desktop View */}
          <div className="hidden md:flex gap-4 relative">
            {/* Left Side - Menu Icons */}
            <div className="flex flex-col gap-3 bg-white rounded-2xl border border-[#EEF0F4] p-4 w-[255px] shrink-0">
              {menuCategories.map((category) => (
                <div
                  key={category.id}
                  onClick={() => setSelectedMenuCategory(category.id)}
                  className={`flex items-center gap-4 px-3 py-[6px] rounded-lg cursor-pointer transition-colors ${
                    selectedMenuCategory === category.id ? "bg-[#1E293B]" : ""
                  }`}
                >
                  <div className="w-[17px] h-[17px] relative flex-shrink-0">
                    {renderCategoryIcon(
                      category,
                      selectedMenuCategory === category.id
                    )}
                  </div>
                  <span
                    className={`text-[16px] font-medium tracking-[-0.02em] ${
                      selectedMenuCategory === category.id
                        ? "text-[#F6F7FB]"
                        : "text-[#64748B]"
                    }`}
                    style={{ fontFamily: "DM Sans", lineHeight: "30px" }}
                  >
                    {category.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Vertical Divider Line */}
            <div className="absolute left-[255px] top-0 bottom-0 flex items-center">
              <div
                style={{
                  width: "0.5px",
                  height: "352px",
                  backgroundColor: "#94A3B8",
                  opacity: 1,
                }}
              />
            </div>

            {/* Right Side - Permissions Grid */}
            <div className="flex-1 bg-white rounded-2xl border border-[#EEF0F4] p-6">
              <div className="flex flex-col gap-6">
                {displayGroups.map((category) => (
                  <div
                    key={category.id}
                    className="flex flex-col gap-4"
                    onMouseEnter={() => setHoveredCategory(category.id)}
                    onMouseLeave={() => setHoveredCategory(null)}
                  >
                    {/* Category Header */}
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "30px" }}
                      >
                        {category.name}
                      </span>

                      {/* Select All Checkbox - appears on hover */}
                      <div
                        className="flex items-center gap-[6px] transition-opacity duration-200"
                        style={{ opacity: hoveredCategory === category.id ? 1 : 0 }}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectAll(category)}
                          className="flex items-center justify-center transition-all cursor-pointer relative"
                          style={{
                            width: "15px",
                            height: "15px",
                            backgroundColor: areAllCategoryPermissionsChecked(category)
                              ? "#4F46E5"
                              : "#FFFFFF",
                            border: `2px solid ${
                              areAllCategoryPermissionsChecked(category)
                                ? "#4F46E5"
                                : "#D1D5DB"
                            }`,
                            borderRadius: "2.5px",
                          }}
                          aria-label={`Select all permissions for ${category.name}`}
                        >
                          {areAllCategoryPermissionsChecked(category) && (
                            <svg
                              className="absolute"
                              style={{
                                width: "12px",
                                height: "12px",
                                top: "50%",
                                left: "50%",
                                transform: "translate(-50%, -50%)",
                              }}
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M20 6L9 17L4 12"
                                stroke="white"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                        <span
                          className="text-[14px] font-medium text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
                        >
                          Select all
                        </span>
                      </div>
                    </div>

                    {/* Permissions Row */}
                    <div className="flex flex-wrap gap-x-[31px] gap-y-4">
                      {category.permissions.map((permission) => (
                        <div key={permission.id} className="flex items-center gap-[6px] shrink-0">
                          {/* Checkbox */}
                          <button
                            type="button"
                            onClick={() => onPermissionToggle(permission.id)}
                            className="block cursor-pointer relative"
                            style={{
                              width: "15px",
                              height: "15px",
                              minWidth: "15px",
                              minHeight: "15px",
                              maxWidth: "15px",
                              maxHeight: "15px",
                              flexShrink: 0,
                              backgroundColor: isPermissionChecked(permission.id)
                                ? "#4F46E5"
                                : "#FFFFFF",
                              border: `2px solid ${
                                isPermissionChecked(permission.id)
                                  ? "#4F46E5"
                                  : "#D1D5DB"
                              }`,
                              borderRadius: "2.5px",
                              padding: 0,
                            }}
                            aria-label={`Toggle ${permission.label} permission for ${category.name}`}
                          >
                            {isPermissionChecked(permission.id) && (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="absolute"
                                style={{
                                  top: "50%",
                                  left: "50%",
                                  transform: "translate(-50%, -50%)",
                                }}
                              >
                                <path
                                  d="M20 6L9 17L4 12"
                                  stroke="white"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </button>

                          {/* Permission Label */}
                          <span
                            className="text-[14px] font-medium text-[#1E293B] tracking-[-0.02em] truncate"
                            style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
                          >
                            {permission.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Divider Line - Dashed */}
                    <div className="w-full mt-2" style={{ height: "0.3px" }}>
                      <svg width="100%" height="1" style={{ display: "block" }}>
                        <line
                          x1="0"
                          y1="0"
                          x2="100%"
                          y2="0"
                          stroke="#94A3B8"
                          strokeWidth="0.3"
                          strokeDasharray="8 8"
                          opacity="1"
                        />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
