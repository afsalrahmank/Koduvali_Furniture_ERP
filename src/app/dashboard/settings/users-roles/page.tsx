"use client";

import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import Link from "next/link";
import Image from "next/image";
import { useRef, useState, useEffect, useCallback } from "react";
import {
  MoreHorizontal,
  Plus,
  SquarePen,
  Trash2,
  Ban,
  SquareActivity,
  Eye,
  EyeOff,
  CheckCircle,
} from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import Select, { SingleValue } from "react-select";
import { CustomDateInput } from "@/components/CustomDateInput";
import RoleFormBasicInfo from "./components/RoleFormBasicInfo";
import RolePermissions from "@/app/dashboard/settings/users-roles/components/RolePermissions";
import { RoleFormData, RoleFormErrors, RoleType } from "./types/roleTypes";
import {
  fetchUsers,
  createEmployeeComplete,
  updateUserRole,
  updateUserPassword,
  deactivateUser,
  activateUser,
} from "./services/usersApi";
import {
  fetchRoles,
  fetchRoleById,
  createRole,
  updateRole,
  deleteRole,
} from "./services/rolesApi";
import { assignPermissionsToRole, fetchPermissions } from "./services/permissionsApi";
import { User, Role, PaginationMeta, PermissionDefinition } from "./types/apiTypes";
import { Pagination } from "../../purchase/invoice/components/Pagination";
import ShimmerLoader from "../../components/ShimmerLoader";
import { useAuthContext } from "@/context/AuthContext";

type FormData = {
  name: string;
  employeeCode: string;
  phoneNumber1: string;
  gender: "male" | "female" | "other" | null;
  jobTitle: string;
  dateOfJoin: string;
  wageType: "Hourly" | "Daily" | "Weekly" | "Monthly" | null;
  remuneration: string;
  username: string;
  password: string;
  secretKey: string;
  counterCode: string | null;
  roleId: string | null;
  phoneNumber2: string;
  email: string;
  address: string;
  place: string;
  pincode: string;
  state: string;
  qualification: string;
  bloodGroup: string;
  dateOfBirth: string;
  aadhaarNumber: string;
  passportNumber: string;
  licenceNumber: string;
  accountNumber: string;
  bankName: string;
  branch: string;
  ifscCode: string;
  upiId: string;
  accountPhoneNumber: string;
  openingBalance: string;
  isDebit: boolean | null;
  openingBalanceDate: string;
};

type FormErrors = {
  [K in keyof FormData]?: string;
};

export default function UsersRolesPage() {
  const { isInitialized } = useAuthContext();
  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
  // displayTab lags behind during transition to allow fade-out, then updates to fade-in
  const [displayTab, setDisplayTab] = useState<"users" | "roles">("users");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isAddUserMode, setIsAddUserMode] = useState(false);
  const [isAddRoleMode, setIsAddRoleMode] = useState(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isContactCardExpanded, setIsContactCardExpanded] =
    useState<boolean>(false);
  const [isJobSalaryBankExpanded, setIsJobSalaryBankExpanded] =
    useState<boolean>(false);
  const [isLoginCredentialsExpanded, setIsLoginCredentialsExpanded] =
    useState<boolean>(false);
  const [isAdvanceCreditExpanded, setIsAdvanceCreditExpanded] =
    useState<boolean>(false);
  const [sameAsPrimaryPhone, setSameAsPrimaryPhone] = useState<boolean>(false);

  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isSubmittingUser, setIsSubmittingUser] = useState(false);

  // Roles state
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [permissionDefinitions, setPermissionDefinitions] = useState<PermissionDefinition[]>([]);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error";
  }>({
    show: false,
    message: "",
    type: "success",
  });

  const [formData, setFormData] = useState<FormData>({
    name: "",
    employeeCode: "",
    phoneNumber1: "",
    gender: null,
    jobTitle: "",
    dateOfJoin: "",
    wageType: "Monthly",
    remuneration: "",
    username: "",
    password: "",
    secretKey: "",
    counterCode: null,
    roleId: null,
    phoneNumber2: "",
    email: "",
    address: "",
    place: "",
    pincode: "",
    state: "",
    qualification: "",
    bloodGroup: "",
    dateOfBirth: "",
    aadhaarNumber: "",
    passportNumber: "",
    licenceNumber: "",
    accountNumber: "",
    bankName: "",
    branch: "",
    ifscCode: "",
    upiId: "",
    accountPhoneNumber: "",
    openingBalance: "",
    isDebit: true,
    openingBalanceDate: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Role form state
  const [roleFormData, setRoleFormData] = useState<RoleFormData>({
    name: "",
    type: null,
    description: "",
    canCreateSubRoles: false,
    permissionIds: [],
  });

  const [roleErrors, setRoleErrors] = useState<RoleFormErrors>({});

  // Delete role confirmation state
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

  // Deactivate/Activate confirmation states
  const [userToToggle, setUserToToggle] = useState<User | null>(null);
  const [roleToToggle, setRoleToToggle] = useState<Role | null>(null);

  const handleInputChange = (
    field: keyof FormData,
    value: string | number | boolean | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleRoleInputChange = (
    field: keyof RoleFormData,
    value: string | boolean | RoleType | null
  ) => {
    setRoleFormData((prev) => ({ ...prev, [field]: value }));
    if (roleErrors[field]) {
      setRoleErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    setRoleFormData((prev) => {
      const isCurrentlySelected = prev.permissionIds.includes(permissionId);
      return {
        ...prev,
        permissionIds: isCurrentlySelected
          ? prev.permissionIds.filter((id) => id !== permissionId)
          : [...prev.permissionIds, permissionId],
      };
    });
  };

  const validateRoleForm = () => {
    const newErrors: RoleFormErrors = {};
    if (!roleFormData.name) newErrors.name = "Role name is required";
    if (!roleFormData.type) newErrors.type = "Role type is required";
    if (!roleFormData.description)
      newErrors.description = "Description is required";

    setRoleErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRoleSubmit = async () => {
    if (!validateRoleForm()) {
      return;
    }

    setIsSubmittingRole(true);
    try {
      const rolePayload = {
        name: roleFormData.name,
        type: roleFormData.type!,
        description: roleFormData.description,
        canCreateSubRoles: roleFormData.canCreateSubRoles,
      };

      let createdRole: Role;
      if (editingRoleId) {
        // Update existing role
        createdRole = await updateRole(editingRoleId, rolePayload);
        showSnackbar("Role updated successfully!", "success");
      } else {
        // Create new role
        createdRole = await createRole(rolePayload);
        showSnackbar("Role created successfully!", "success");
      }

      // Assign permissions if any are selected
      if (roleFormData.permissionIds.length > 0) {
        try {
          await assignPermissionsToRole(createdRole.id, {
            permissionIds: roleFormData.permissionIds,
          });
        } catch (permError) {
          console.error("Failed to assign permissions:", permError);
          showSnackbar(
            "Role created but failed to assign permissions. Please update manually.",
            "error"
          );
        }
      }

      // Reset form and exit add mode
      setRoleFormData({
        name: "",
        type: null,
        description: "",
        canCreateSubRoles: false,
        permissionIds: [],
      });
      setRoleErrors({});
      setIsAddRoleMode(false);
      setEditingRoleId(null);

      // Reload roles list
      await loadRoles();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to save role";
      showSnackbar(errorMessage, "error");

      // Map API errors to form fields if possible
      if (error instanceof Error && error.message.includes("name")) {
        setRoleErrors({ name: error.message });
      }
    } finally {
      setIsSubmittingRole(false);
    }
  };

  const handleUserSubmit = async () => {
    // Validate all cards
    if (
      !validateFirstCard() ||
      !validateContactCard() ||
      !validateJobSalaryCard() ||
      !validateLoginCard()
    ) {
      showSnackbar("Please fill in all required fields", "error");
      return;
    }

    setIsSubmittingUser(true);
    try {
      if (editingUserId) {
        // Update user role if changed
        if (formData.roleId) {
          await updateUserRole(editingUserId, { roleId: formData.roleId });
        }
        // Update password if provided
        if (formData.password) {
          await updateUserPassword(editingUserId, {
            password: formData.password,
          });
        }
        showSnackbar("User updated successfully!", "success");
      } else {
        // Create new employee and user using unified API
        // Convert wageType from form format ("Monthly") to API format ("monthly")
        const wageTypeMap: Record<string, string> = {
          Hourly: "hourly",
          Daily: "daily",
          Weekly: "weekly",
          Monthly: "monthly",
        };
        const apiWageType = formData.wageType
          ? (wageTypeMap[formData.wageType] as
              | "hourly"
              | "daily"
              | "weekly"
              | "monthly")
          : "monthly";

        // Build the payload for the unified API
        const employeePayload = {
          name: formData.name,
          employeeCode: formData.employeeCode,
          phoneNumber1: formData.phoneNumber1,
          phoneNumber2: formData.phoneNumber2 || undefined,
          gender: formData.gender!,
          email: formData.email || undefined,
          address: formData.address || undefined,
          place: formData.place || undefined,
          pincode: formData.pincode || undefined,
          state: formData.state || undefined,
          qualification: formData.qualification || undefined,
          bloodGroup: formData.bloodGroup || undefined,
          dateOfBirth: formData.dateOfBirth || undefined,
          aadhaarNumber: formData.aadhaarNumber || undefined,
          passportNumber: formData.passportNumber || undefined,
          licenceNumber: formData.licenceNumber || undefined,
          jobTitle: formData.jobTitle,
          dateOfJoin: formData.dateOfJoin,
          wageType: apiWageType,
          remuneration: Number(formData.remuneration),
          openingBalance: formData.openingBalance
            ? Number(formData.openingBalance)
            : undefined,
          isDebit: formData.isDebit ?? undefined,
          openingBalanceDate: formData.openingBalanceDate || undefined,
          accountNumber: formData.accountNumber || undefined,
          bankName: formData.bankName || undefined,
          branch: formData.branch || undefined,
          ifscCode: formData.ifscCode || undefined,
          upiId: formData.upiId || undefined,
          accountPhoneNumber: formData.accountPhoneNumber || undefined,
          roleId: formData.roleId!,
          username: formData.employeeCode,
          password: formData.password,
          counterCode: formData.counterCode || undefined,
        };

        await createEmployeeComplete(employeePayload);
        showSnackbar("Employee and user created successfully!", "success");
      }

      // Reset form
      setFormData({
        name: "",
        employeeCode: "",
        phoneNumber1: "",
        gender: null,
        jobTitle: "",
        dateOfJoin: "",
        wageType: "Monthly",
        remuneration: "",
        username: "",
        password: "",
        secretKey: "",
        counterCode: null,
        roleId: null,
        phoneNumber2: "",
        email: "",
        address: "",
        place: "",
        pincode: "",
        state: "",
        qualification: "",
        bloodGroup: "",
        dateOfBirth: "",
        aadhaarNumber: "",
        passportNumber: "",
        licenceNumber: "",
        accountNumber: "",
        bankName: "",
        branch: "",
        ifscCode: "",
        upiId: "",
        accountPhoneNumber: "",
        openingBalance: "",
        isDebit: true,
        openingBalanceDate: "",
      });
      setErrors({});
      setIsAddUserMode(false);
      setEditingUserId(null);
      setSameAsPrimaryPhone(false);

      // Reload users list
      await loadUsers();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to save user";
      showSnackbar(errorMessage, "error");

      // Map API errors to form fields if possible
      if (error instanceof Error) {
        if (error.message.includes("username")) {
          setErrors({ username: error.message });
        } else if (error.message.includes("email")) {
          setErrors({ email: error.message });
        } else if (error.message.includes("employee")) {
          setErrors({ employeeCode: error.message });
        }
      }
    } finally {
      setIsSubmittingUser(false);
    }
  };

  const validateFirstCard = () => {
    const newErrors: FormErrors = {};
    if (!formData.employeeCode)
      newErrors.employeeCode = "Employee Code is required";
    if (!formData.name) newErrors.name = "Full Name is required";
    // Email is optional, but validate format if provided
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid";
    }
    if (!formData.dateOfJoin) newErrors.dateOfJoin = "Date of Join is required";
    if (!formData.gender) newErrors.gender = "Gender is required";
    if (!formData.phoneNumber1)
      newErrors.phoneNumber1 = "Phone number is required";
    if (!formData.roleId) newErrors.roleId = "Role is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateContactCard = () => {
    // Contact & Personal Information section is optional
    // No validation required - always return true
    return true;
  };

  const validateJobSalaryCard = () => {
    // const newErrors: FormErrors = {};
    // if (!formData.jobTitle) newErrors.jobTitle = "Job Title is required";
    // if (!formData.wageType) newErrors.wageType = "Wage Type is required";
    // if (!formData.remuneration) {
    //   newErrors.remuneration = "Remuneration is required";
    // } else if (isNaN(Number(formData.remuneration))) {
    //   newErrors.remuneration = "Remuneration must be a number";
    // }
    // if (!formData.accountNumber)
    //   newErrors.accountNumber = "Bank Account Number is required";
    // if (!formData.bankName) newErrors.bankName = "Bank Name is required";
    // if (!formData.branch) newErrors.branch = "Bank Branch is required";
    // if (!formData.ifscCode) newErrors.ifscCode = "IFSC Code is required";
    // if (!formData.accountPhoneNumber)
    //   newErrors.accountPhoneNumber = "Bank Linked Mobile Number is required";
    // setErrors(newErrors);
    // return Object.keys(newErrors).length === 0;
    // optional validation required - always return true
    return true;
  };

  const validateLoginCard = () => {
    const newErrors: FormErrors = {};
    // Username is automatically set to employeeCode, so validate employeeCode instead
    if (!formData.employeeCode)
      newErrors.username =
        "Employee Code is required (this will be your username)";
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateAdvanceCard = () => {
    // Advance/Credit Detail section is optional
    // No validation required - always return true
    return true;
  };

  const basicInfoCardRef = useRef<HTMLDivElement>(null);
  const contactCardRef = useRef<HTMLDivElement>(null);
  const jobSalaryCardRef = useRef<HTMLDivElement>(null);
  const loginCredentialsCardRef = useRef<HTMLDivElement>(null);
  const advanceCreditCardRef = useRef<HTMLDivElement>(null);

  // Show snackbar helper
  const showSnackbar = (message: string, type: "success" | "error") => {
    setSnackbar({ show: true, message, type });
    setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  // Load users function
  const loadUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);
    try {
      const response = await fetchUsers({
        search: searchQuery || undefined,
        page: currentPage,
        limit: 10,
      });
      setUsers(response.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load users";
      setUsersError(errorMessage);
      showSnackbar(errorMessage, "error");
    } finally {
      setIsLoadingUsers(false);
    }
  }, [searchQuery, currentPage]);

  // Load roles function
  const loadRoles = useCallback(async () => {
    setIsLoadingRoles(true);
    setRolesError(null);
    try {
      const rolesData = await fetchRoles();
      setRoles(rolesData);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load roles";
      setRolesError(errorMessage);
      showSnackbar(errorMessage, "error");
    } finally {
      setIsLoadingRoles(false);
    }
  }, []);

  const loadPermissionDefinitions = useCallback(async () => {
    setIsLoadingPermissions(true);
    try {
      const permissionData = await fetchPermissions();
      setPermissionDefinitions(permissionData.filter((item) => item.isActive !== false));
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load permissions";
      showSnackbar(errorMessage, "error");
    } finally {
      setIsLoadingPermissions(false);
    }
  }, []);

  // Debounced search effect for users
  useEffect(() => {
    if (!isInitialized) return;

    const timer = setTimeout(() => {
      if (activeTab === "users") {
        setCurrentPage(1); // Reset to first page on search
        loadUsers();
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, activeTab, loadUsers, isInitialized]);

  // Load users when page changes
  useEffect(() => {
    if (!isInitialized) return;
    if (activeTab === "users") {
      loadUsers();
    }
  }, [currentPage, activeTab, loadUsers, isInitialized]);

  // Load roles when roles tab is active
  useEffect(() => {
    if (!isInitialized) return;
    if (activeTab === "roles") {
      loadRoles();
    }
  }, [activeTab, loadRoles, isInitialized]);

  // Load roles on mount for dropdown
  useEffect(() => {
    if (!isInitialized) return;
    loadRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized]);

  useEffect(() => {
    if (!isInitialized) return;
    loadPermissionDefinitions();
  }, [isInitialized, loadPermissionDefinitions]);

  // Sync accountPhoneNumber with phoneNumber1 when checkbox is checked
  useEffect(() => {
    if (sameAsPrimaryPhone && formData.phoneNumber1) {
      setFormData((prev) => ({
        ...prev,
        accountPhoneNumber: prev.phoneNumber1,
      }));
    }
  }, [sameAsPrimaryPhone, formData.phoneNumber1]);

  const switchTab = (next: "users" | "roles") => {
    if (next === activeTab) return;
    setActiveTab(next);
    setIsAddUserMode(false);
    setIsAddRoleMode(false);
    setEditingUserId(null);
    setEditingRoleId(null);
    setIsTransitioning(true); // start fade-out
    // After fade-out, swap content and fade-in
    window.setTimeout(() => {
      setDisplayTab(next);
      // allow browser to apply DOM changes before fading in
      window.requestAnimationFrame(() => setIsTransitioning(false));
    }, 160);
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
          <li className="text-[#1E293B] font-medium">Users and Roles</li>
        </ol>
      </nav>

      <div className="mb-6">
        <h2
          className="text-[#1E293B]"
          style={{
            fontFamily: "DM Sans",
            fontWeight: 700,
            fontSize: "24px",
            lineHeight: "24px",
            letterSpacing: "-0.02em",
          }}
        >
          {isAddUserMode
            ? "Add User"
            : isAddRoleMode
            ? "Create Role"
            : "Users and Roles"}
        </h2>
      </div>

      {/* Users/Roles Card - Only shown when NOT in Add User mode or Add Role mode */}
      {!isAddUserMode && !isAddRoleMode && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Card Header */}
          <div className="flex items-center justify-between p-5">
            {/* Tabs */}
            <div className="relative w-[307px] h-[41px] rounded-[10px] overflow-hidden">
              {/* Background (Rectangle 363 approximation as full track) */}
              <div
                className="absolute inset-0 rounded-[10px]"
                style={{ background: "rgba(238, 242, 255, 0.4)" }}
              />

              {/* Selection using SVG shapes */}
              <div
                className="absolute top-0 left-0 w-[157px] h-[41px] transition-all duration-300 ease-in-out"
                style={{
                  transform:
                    activeTab === "users"
                      ? "translateX(0)"
                      : "translateX(150px)",
                  opacity: activeTab === "users" ? 1 : 0,
                }}
              >
                <Image
                  src="/usersSwitchSelected.svg"
                  alt=""
                  width={156}
                  height={41}
                  className="w-full h-full"
                />
              </div>

              <div
                className="absolute top-0 right-0 w-[157px] h-[41px] transition-all duration-300 ease-in-out"
                style={{
                  transform:
                    activeTab === "roles"
                      ? "translateX(0)"
                      : "translateX(-150px)",
                  opacity: activeTab === "roles" ? 1 : 0,
                }}
              >
                <Image
                  src="/rolesSwitchSelected.svg"
                  alt=""
                  width={156}
                  height={41}
                  className="w-full h-full"
                />
              </div>

              {/* Labels */}
              <div className="absolute inset-0 grid grid-cols-2">
                <button
                  onClick={() => switchTab("users")}
                  className="relative z-[1] flex items-center justify-center"
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: activeTab === "users" ? 700 : 500,
                    fontSize: "16px",
                    lineHeight: "24px",
                    letterSpacing: "-0.02em",
                    color: activeTab === "users" ? "#F6F7FB" : "#1E293B",
                  }}
                >
                  Users
                </button>
                <button
                  onClick={() => switchTab("roles")}
                  className="relative z-[1] flex items-center justify-center"
                  style={{
                    fontFamily: "DM Sans",
                    fontWeight: activeTab === "roles" ? 700 : 500,
                    fontSize: "16px",
                    lineHeight: "24px",
                    letterSpacing: "-0.02em",
                    color: activeTab === "roles" ? "#F6F7FB" : "#1E293B",
                  }}
                >
                  Roles
                </button>
              </div>
            </div>

            {/* More Button */}
            <button
              className="w-[37px] h-[37px] bg-[rgba(238,242,255,0.4)] rounded-[10px] flex items-center justify-center"
              aria-label="More"
            >
              <MoreHorizontal className="w-6 h-6 text-[#4F46E5]" />
            </button>
          </div>

          {/* Toolbar: Search + Add */}
          <div className="px-5 pb-4">
            <div className="flex flex-col lg:flex-row items-center gap-4 lg:gap-6">
              {/* Search */}
              <div className="relative w-full h-[37px] lg:flex-1">
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-full rounded-full bg-[rgba(148,163,184,0.2)] pl-10 pr-4 text-[14px] leading-5 tracking-[-0.02em] text-[#1E293B] placeholder-[#94A3B8] outline-none"
                  style={{ fontFamily: "DM Sans" }}
                />
                <span className="absolute left-[20px] top-1/2 -translate-y-1/2 w-[11px] h-[11px]">
                  {/* Simple search icon */}
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 11 11"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="5"
                      cy="5"
                      r="3.8"
                      stroke="#64748B"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M9.5 9.5L7.9 7.9"
                      stroke="#2B3674"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </div>

              {/* Add User/Role */}
              <button
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl bg-[#4F46E5] text-[#F6F7FB] text-[14px] font-semibold tracking-[-0.02em] lg:ml-auto"
                aria-label={activeTab === "users" ? "Add User" : "Add Role"}
                style={{ fontFamily: "DM Sans" }}
                onClick={() => {
                  if (activeTab === "users") {
                    setEditingUserId(null);
                    setFormData({
                      name: "",
                      employeeCode: "",
                      phoneNumber1: "",
                      gender: null,
                      jobTitle: "",
                      dateOfJoin: "",
                      wageType: "Monthly",
                      remuneration: "",
                      username: "",
                      password: "",
                      secretKey: "",
                      counterCode: null,
                      roleId: null,
                      phoneNumber2: "",
                      email: "",
                      address: "",
                      place: "",
                      pincode: "",
                      state: "",
                      qualification: "",
                      bloodGroup: "",
                      dateOfBirth: "",
                      aadhaarNumber: "",
                      passportNumber: "",
                      licenceNumber: "",
                      accountNumber: "",
                      bankName: "",
                      branch: "",
                      ifscCode: "",
                      upiId: "",
                      accountPhoneNumber: "",
                      openingBalance: "",
                      isDebit: true,
                      openingBalanceDate: "",
                    });
                    setErrors({});
                    setIsAddUserMode(true);
                    setSameAsPrimaryPhone(false);
                  } else {
                    setEditingRoleId(null);
                    setRoleFormData({
                      name: "",
                      type: null,
                      description: "",
                      canCreateSubRoles: false,
                      permissionIds: [],
                    });
                    setRoleErrors({});
                    setIsAddRoleMode(true);
                  }
                }}
              >
                <Plus className="w-4 h-4" />
                {activeTab === "users" ? "Add user" : "Add role"}
              </button>
            </div>
          </div>

          {/* Table Content */}
          <div className="px-5 pb-5">
            <div className="overflow-x-auto">
              {displayTab === "users" && pagination.totalPages > 1 && (
                <div className="mb-4">
                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                    totalItems={pagination.total}
                    itemsPerPage={pagination.limit}
                    onPageChange={(page) => setCurrentPage(page)}
                  />
                </div>
              )}
              <table className="min-w-full table-fixed">
                {/* Column widths per tab for consistent gaps */}
                {displayTab === "users" ? (
                  <colgroup>
                    <col style={{ width: "30%" }} />
                    <col style={{ width: "30%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "20%" }} />
                  </colgroup>
                ) : (
                  <colgroup>
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "48%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "20%" }} />
                  </colgroup>
                )}
                <thead>
                  {displayTab === "users" ? (
                    <tr className="border-b border-[#E9EDF7]">
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Full Name
                      </th>
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Email
                      </th>
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Role
                      </th>
                      <th
                        className="text-right py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Actions
                      </th>
                    </tr>
                  ) : (
                    <tr className="border-b border-[#E9EDF7]">
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8] whitespace-nowrap"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Sl No
                      </th>
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8] whitespace-nowrap"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Role
                      </th>
                      <th
                        className="text-left py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8] whitespace-nowrap"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Created On
                      </th>
                      <th
                        className="text-right py-3 px-5 md:px-6 text-[14px] font-medium tracking-[-0.02em] text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Actions
                      </th>
                    </tr>
                  )}
                </thead>
                <tbody
                  className={`transition-opacity duration-150 ${
                    isTransitioning ? "opacity-0" : "opacity-100"
                  }`}
                >
                  {displayTab === "users" &&
                    (isLoadingUsers ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-5">
                          <div className="flex flex-col gap-2">
                            <ShimmerLoader height={20} />
                            <ShimmerLoader height={20} />
                            <ShimmerLoader height={20} />
                          </div>
                        </td>
                      </tr>
                    ) : usersError ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 px-5 text-center text-red-500"
                        >
                          {usersError}
                        </td>
                      </tr>
                    ) : users.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 px-5 text-center text-[#64748B]"
                        >
                          No users found
                        </td>
                      </tr>
                    ) : (
                      users.map((user) => (
                        <tr
                          key={user.id}
                          className={`border-b border-[#E9EDF7] last:border-b-0 ${
                            !user.isActive ? "opacity-60" : ""
                          }`}
                        >
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] ${
                              !user.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {user.employee?.name || user.username}
                          </td>
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] ${
                              !user.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {user.employee?.email || "-"}
                          </td>
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] ${
                              !user.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {user.role?.name || "-"}
                          </td>
                          <td className="py-3 px-5 md:px-6">
                            <div className="flex items-center justify-end gap-4 md:gap-5 text-[#171717]">
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Edit"
                                onClick={async () => {
                                  try {
                                    // Load user data for editing
                                    // Note: We might need to fetch full user details
                                    setEditingUserId(user.id);
                                    setIsAddUserMode(true);
                                    setSameAsPrimaryPhone(false);
                                    // Pre-populate form with user data
                                    if (user.employee) {
                                      const employee = user.employee;
                                      const accountPhone =
                                        employee.accountPhoneNumber || "";
                                      const primaryPhone =
                                        employee.phoneNumber1 || "";

                                      // Convert wageType from API format (lowercase) to form format (capitalized)
                                      const wageTypeReverseMap: Record<
                                        string,
                                        string
                                      > = {
                                        hourly: "Hourly",
                                        daily: "Daily",
                                        weekly: "Weekly",
                                        monthly: "Monthly",
                                      };
                                      const formWageType = employee.wageType
                                        ? (wageTypeReverseMap[
                                            employee.wageType.toLowerCase()
                                          ] as
                                            | "Hourly"
                                            | "Daily"
                                            | "Weekly"
                                            | "Monthly") || null
                                        : null;

                                      setFormData((prev) => ({
                                        ...prev,
                                        // Basic info
                                        name: employee.name || "",
                                        employeeCode:
                                          employee.employeeCode || "",
                                        email: employee.email || "",
                                        phoneNumber1: primaryPhone,
                                        phoneNumber2:
                                          employee.phoneNumber2 || "",
                                        gender: employee.gender || null,
                                        dateOfBirth: employee.dateOfBirth || "",

                                        // Contact & Personal Information
                                        address: employee.address || "",
                                        place: employee.place || "",
                                        pincode: employee.pincode || "",
                                        state: employee.state || "",
                                        qualification:
                                          employee.qualification || "",
                                        bloodGroup: employee.bloodGroup || "",

                                        // Identity Documents
                                        aadhaarNumber:
                                          employee.aadhaarNumber || "",
                                        passportNumber:
                                          employee.passportNumber || "",
                                        licenceNumber:
                                          employee.licenceNumber || "",

                                        // Job & Salary Information
                                        jobTitle: employee.jobTitle || "",
                                        dateOfJoin: employee.dateOfJoin || "",
                                        wageType: formWageType,
                                        remuneration: employee.remuneration
                                          ? String(employee.remuneration)
                                          : "",

                                        // Bank Details
                                        accountNumber:
                                          employee.accountNumber || "",
                                        bankName: employee.bankName || "",
                                        branch: employee.branch || "",
                                        ifscCode: employee.ifscCode || "",
                                        upiId: employee.upiId || "",
                                        accountPhoneNumber: accountPhone,

                                        // Advance & Credit Information
                                        openingBalance: employee.openingBalance
                                          ? String(employee.openingBalance)
                                          : "",
                                        isDebit: employee.isDebit ?? true,
                                        openingBalanceDate:
                                          employee.openingBalanceDate || "",

                                        // User credentials
                                        username: user.username || "",
                                        counterCode: user.counterCode || null,
                                        roleId: user.roleId,

                                        // Password fields should remain empty for security
                                        password: "",
                                        secretKey: "",
                                      }));
                                      // Set checkbox if account phone matches primary phone
                                      if (
                                        accountPhone &&
                                        accountPhone === primaryPhone
                                      ) {
                                        setSameAsPrimaryPhone(true);
                                      }
                                    } else {
                                      // If no employee data, still populate user fields
                                      setFormData((prev) => ({
                                        ...prev,
                                        username: user.username || "",
                                        counterCode: user.counterCode || null,
                                        roleId: user.roleId,
                                        password: "",
                                        secretKey: "",
                                      }));
                                    }
                                  } catch {
                                    showSnackbar(
                                      "Failed to load user data",
                                      "error"
                                    );
                                  }
                                }}
                              >
                                <SquarePen className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label={
                                  user.isActive ? "Deactivate" : "Activate"
                                }
                                onClick={() => setUserToToggle(user)}
                              >
                                {user.isActive ? (
                                  <Ban className="w-[18px] h-[18px]" />
                                ) : (
                                  <CheckCircle className="w-[18px] h-[18px]" />
                                )}
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Delete"
                                onClick={() => {
                                  showSnackbar(
                                    "Delete functionality not available",
                                    "error"
                                  );
                                }}
                              >
                                <Trash2 className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Activity"
                                onClick={() => {
                                  showSnackbar(
                                    "Activity log not available",
                                    "error"
                                  );
                                }}
                              >
                                <SquareActivity className="w-[18px] h-[18px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ))}
                  {displayTab === "roles" &&
                    (isLoadingRoles ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-5">
                          <div className="flex flex-col gap-2">
                            <ShimmerLoader height={20} />
                            <ShimmerLoader height={20} />
                            <ShimmerLoader height={20} />
                          </div>
                        </td>
                      </tr>
                    ) : rolesError ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 px-5 text-center text-red-500"
                        >
                          {rolesError}
                        </td>
                      </tr>
                    ) : roles.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 px-5 text-center text-[#64748B]"
                        >
                          No roles found
                        </td>
                      </tr>
                    ) : (
                      roles.map((role, i) => (
                        <tr
                          key={role.id}
                          className={`border-b border-[#E9EDF7] last:border-b-0 ${
                            !role.isActive ? "opacity-60" : ""
                          }`}
                        >
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] whitespace-nowrap ${
                              !role.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {i + 1}
                          </td>
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] whitespace-nowrap ${
                              !role.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {role.name}
                          </td>
                          <td
                            className={`py-3 px-5 md:px-6 text-[14px] font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums ${
                              !role.isActive
                                ? "text-[#94A3B8]"
                                : "text-[#1E293B]"
                            }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {role.createdAt
                              ? new Date(role.createdAt).toLocaleDateString()
                              : "-"}
                          </td>
                          <td className="py-3 px-5 md:px-6">
                            <div className="flex items-center justify-end gap-4 md:gap-5 text-[#171717]">
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Edit"
                                onClick={async () => {
                                  try {
                                    const roleData = await fetchRoleById(
                                      role.id
                                    );
                                    setEditingRoleId(role.id);
                                    setRoleFormData({
                                      name: roleData.name,
                                      type: roleData.type,
                                      description: roleData.description || "",
                                      canCreateSubRoles:
                                        roleData.canCreateSubRoles || false,
                                      permissionIds:
                                        roleData.rolePermissions?.map(
                                          (rp) => rp.permission.id
                                        ) || [],
                                    });
                                    setIsAddRoleMode(true);
                                  } catch {
                                    showSnackbar(
                                      "Failed to load role data",
                                      "error"
                                    );
                                  }
                                }}
                              >
                                <SquarePen className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label={
                                  role.isActive ? "Deactivate" : "Activate"
                                }
                                onClick={() => setRoleToToggle(role)}
                              >
                                {role.isActive ? (
                                  <Ban className="w-[18px] h-[18px]" />
                                ) : (
                                  <CheckCircle className="w-[18px] h-[18px]" />
                                )}
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Delete"
                                onClick={() => setRoleToDelete(role)}
                              >
                                <Trash2 className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-gray-50"
                                aria-label="Activity"
                                onClick={() => {
                                  showSnackbar(
                                    "Activity log not available",
                                    "error"
                                  );
                                }}
                              >
                                <SquareActivity className="w-[18px] h-[18px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ))}
                </tbody>
              </table>
            </div>
            {displayTab === "users" && pagination.totalPages > 1 && (
              <div className="mt-4">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.total}
                  itemsPerPage={pagination.limit}
                  onPageChange={(page) => setCurrentPage(page)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add User Form - Separate cards shown when in Add User mode */}
      {isAddUserMode && (
        <>
          {/* Basic Information Card */}
          <div
            ref={basicInfoCardRef}
            className="w-full p-8 add-user-form bg-white rounded-2xl border border-[#EEF0F4] mb-7"
            style={{ fontFamily: "DM Sans" }}
          >
            {/* Form container */}
            <div className="flex flex-col gap-8">
              {/* Row: Employee ID / Employee Code - inline with fixed input sizes on desktop */}
              <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-16">
                {/* Employee ID pair */}
                {/* <div className="flex items-center gap-4 md:gap-[32px]">
                  <label className="hidden md:block w-[148px] text-left text-[16px] font-semibold text-[#111] whitespace-nowrap">
                    Employee ID
                  </label>
                  <div className="md:hidden block text-[16px] font-semibold text-[#111] whitespace-nowrap">
                    Employee ID
                  </div>
                  <input
                    className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] w-full md:w-auto focus:border-black focus:ring-1 focus:ring-black"
                    style={{ width: "316px", height: "48px" }}
                    placeholder="Enter employee ID"
                  />
                </div> */}
                {/* Employee Code pair */}
                <div className="flex items-center gap-4 md:gap-[32px]">
                  <label className="hidden md:block w-[148px] text-left text-[16px] font-semibold text-[#111] whitespace-nowrap">
                    Employee Code
                  </label>
                  <div className="md:hidden block text-[16px] font-semibold text-[#111] whitespace-nowrap">
                    Employee Code
                  </div>
                  <input
                    className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] w-full md:w-auto focus:border-black focus:ring-1 focus:ring-black"
                    style={{ width: "316px", height: "48px" }}
                    placeholder="Enter employee code"
                    value={formData.employeeCode}
                    onChange={(e) =>
                      handleInputChange("employeeCode", e.target.value)
                    }
                  />
                  {errors.employeeCode && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.employeeCode}
                    </p>
                  )}
                </div>
              </div>

              {/* Counter selection toggle - label and list inline, with dashed divider below */}
              {/* <div className="flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
                  <span className="text-[16px] font-semibold text-[#111] md:w-[148px] md:text-left whitespace-nowrap">
                    Select Counter
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {["Counter A", "Counter B", "Counter C", "Counter D"].map(
                      (c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedCounter(c)}
                          className={`inline-flex items-center justify-center gap-[10px] w-[124px] h-[34px] px-4 py-2 rounded-[25px] border text-[14px] transition-colors ${
                            selectedCounter === c
                              ? "bg-[#1E293B] text-[#F6F7FB] border-white"
                              : "bg-[#EEF2FF] text-[#64748B] border-transparent"
                          }`}
                        >
                          {c}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <div
                  className="w-full mt-1"
                  style={{
                    height: "1px",
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #94A3B8, #94A3B8 16px, transparent 16px, transparent 28px)",
                  }}
                />
              </div> */}

              {/* Row: Full Name / Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col gap-2">
                  <label className="text-[16px] font-semibold text-[#111] md:w-[148px] whitespace-nowrap">
                    Full Name
                  </label>
                  <input
                    className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                    placeholder="Enter user full name"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                  />
                  {errors.name && (
                    <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[16px] font-semibold text-[#111]">
                    Email Address (Optional)
                  </label>
                  <input
                    className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                    placeholder="Enter user email address"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                  />
                  {errors.email && (
                    <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                  )}
                </div>
              </div>

              {/* Row: Date of Join and Gender on the same line */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col gap-2">
                  <label className="text-[16px] font-semibold text-[#111]">
                    Date of Join
                  </label>
                  <CustomDateInput
                    placeholder="Select Joined Date"
                    className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] focus:border-black focus:ring-1 focus:ring-black"
                    value={formData.dateOfJoin}
                    onChange={(e) =>
                      handleInputChange("dateOfJoin", e.target.value)
                    }
                  />
                  {errors.dateOfJoin && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.dateOfJoin}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2 md:mt-1.5">
                  <label className="text-[16px] font-semibold text-[#111]">
                    Gender
                  </label>
                  <div className="flex items-center gap-4">
                    {(["male", "female", "other"] as const).map((g) => (
                      <label
                        key={g}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] cursor-pointer ${
                          formData.gender === g
                            ? "bg-[#EEF2FF]"
                            : "bg-transparent"
                        }`}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={() => handleInputChange("gender", g)}
                          className="hidden"
                        />
                        <span
                          className={`w-5 h-5 flex items-center justify-center border rounded-full transition-colors ${
                            formData.gender === g
                              ? "bg-[#4F46E5] border-[#4F46E5]"
                              : "border-[#94A3B8]"
                          }`}
                        >
                          {formData.gender === g && (
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M20 6L9 17L4 12"
                                stroke="white"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        <span
                          className="text-[14px] font-medium text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {g.charAt(0).toUpperCase() + g.slice(1)}
                        </span>
                      </label>
                    ))}
                  </div>
                  {errors.gender && (
                    <p className="text-red-500 text-xs mt-1">{errors.gender}</p>
                  )}
                </div>
              </div>

              {/* Phone Number and Assign role on the same line */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Phone */}
                <div className="flex flex-col gap-2">
                  <label className="text-[16px] font-semibold text-[#111]">
                    Phone Number
                  </label>
                  <PhoneInput
                    international
                    defaultCountry="IN"
                    value={formData.phoneNumber1}
                    onChange={(value) =>
                      handleInputChange("phoneNumber1", value || "")
                    }
                    placeholder="Enter user phone number"
                    className="add-user-phone-input"
                    style={
                      {
                        "--PhoneInputCountrySelectArrow-color": "#6B7280",
                        "--PhoneInput-color--focus": "#000000",
                      } as React.CSSProperties
                    }
                  />
                  {errors.phoneNumber1 && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.phoneNumber1}
                    </p>
                  )}
                </div>
                {/* Assign Role */}
                <div className="flex flex-col gap-2">
                  <label className="text-[16px] font-semibold text-[#111]">
                    Assign Role
                  </label>
                  <Select<{ value: string; label: string }, false>
                    options={roles.map((r) => ({ value: r.id, label: r.name }))}
                    value={
                      formData.roleId
                        ? roles.find((r) => r.id === formData.roleId)
                          ? {
                              value: formData.roleId,
                              label: roles.find(
                                (r) => r.id === formData.roleId
                              )!.name,
                            }
                          : null
                        : null
                    }
                    onChange={(
                      option: SingleValue<{ value: string; label: string }>
                    ) => {
                      handleInputChange("roleId", option ? option.value : null);
                    }}
                    placeholder="Select user role"
                    instanceId="assign-role-select"
                    isLoading={isLoadingRoles}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: 48,
                        height: 48,
                        borderRadius: 14,
                        borderColor: state.isFocused
                          ? "#000000"
                          : "transparent",
                        backgroundColor: "rgba(217, 217, 217, 0.16)",
                        boxShadow: state.isFocused
                          ? "0 0 0 1px #000000"
                          : "none",
                        paddingLeft: 16,
                        "&:hover": {
                          borderColor: state.isFocused
                            ? "#000000"
                            : "rgba(156, 163, 175, 0.5)",
                        },
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        padding: 0,
                      }),
                      input: (base) => ({
                        ...base,
                        margin: 0,
                        padding: 0,
                      }),
                      placeholder: (base) => ({
                        ...base,
                        color: "#94A3B8",
                        fontSize: "16px",
                      }),
                      singleValue: (base) => ({
                        ...base,
                        color: "#1E293B",
                        fontSize: "16px",
                      }),
                      menu: (base) => ({
                        ...base,
                        borderRadius: 14,
                        overflow: "hidden",
                        boxShadow:
                          "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                      }),
                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isFocused
                          ? "#f3f4f6"
                          : "#ffffff",
                        color: "#111827",
                        cursor: "pointer",
                        fontSize: "16px",
                        padding: "12px 16px",
                      }),
                      dropdownIndicator: (base) => ({
                        ...base,
                        color: "#1E293B",
                        paddingRight: 16,
                      }),
                      indicatorSeparator: () => ({ display: "none" }),
                    }}
                    theme={(theme) => ({
                      ...theme,
                      borderRadius: 14,
                      colors: {
                        ...theme.colors,
                        primary: "#000000",
                        primary25: "#f3f4f6",
                      },
                    })}
                  />
                  {errors.roleId && (
                    <p className="text-red-500 text-xs mt-1">{errors.roleId}</p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-4 pt-2">
                <button
                  className="h-10 px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    if (validateFirstCard()) {
                      setIsContactCardExpanded(true);
                      setTimeout(() => {
                        contactCardRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }, 300);
                    }
                  }}
                  disabled={isSubmittingUser}
                >
                  Proceed to next
                </button>
              </div>
            </div>
          </div>

          {/* Contact & Personal Information Card */}
          <div
            ref={contactCardRef}
            className="bg-white rounded-2xl border border-[#EEF0F4] w-full overflow-hidden mb-7"
          >
            <div
              className="p-8 flex items-center justify-between cursor-pointer"
              style={{ fontFamily: "DM Sans", minHeight: "84px" }}
              onClick={() => setIsContactCardExpanded((v) => !v)}
            >
              <div className="flex items-center">
                <h3
                  className="text-[17px] font-semibold tracking-[-0.02em] text-black"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  Contact & Personal Information (Optional)
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-[14px] font-medium text-black tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  {isContactCardExpanded ? "Collapse" : "Expand"}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`${
                    isContactCardExpanded ? "rotate-180" : ""
                  } transition-transform`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#171717"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
            <div
              className={`collapsible-content ${
                isContactCardExpanded ? "expanded" : ""
              }`}
            >
              <div className="px-8 pb-8" style={{ fontFamily: "DM Sans" }}>
                <div className="flex flex-col gap-8">
                  {/* Row 1: House Name / Place/Area */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        House Name
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter house name"
                        value={formData.address}
                        onChange={(e) =>
                          handleInputChange("address", e.target.value)
                        }
                      />
                      {errors.address && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.address}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Place/ Area
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter user place/area"
                        value={formData.place}
                        onChange={(e) =>
                          handleInputChange("place", e.target.value)
                        }
                      />
                      {errors.place && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.place}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: State / PIN Code */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        State
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter user state"
                        value={formData.state}
                        onChange={(e) =>
                          handleInputChange("state", e.target.value)
                        }
                      />
                      {errors.state && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.state}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        PIN Code
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter user PIN Code"
                        value={formData.pincode}
                        onChange={(e) =>
                          handleInputChange("pincode", e.target.value)
                        }
                      />
                      {errors.pincode && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.pincode}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Qualification / Blood Group / Date of Birth */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Qualification
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter user educational qualification"
                        value={formData.qualification}
                        onChange={(e) =>
                          handleInputChange("qualification", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Blood Group
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter user blood group"
                        value={formData.bloodGroup}
                        onChange={(e) =>
                          handleInputChange("bloodGroup", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Date of Birth
                      </label>
                      <CustomDateInput
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Select date of birth"
                        value={formData.dateOfBirth}
                        onChange={(e) =>
                          handleInputChange("dateOfBirth", e.target.value)
                        }
                      />
                      {errors.dateOfBirth && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.dateOfBirth}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 4: Alternate Mobile Number / Aadhar Number */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Alternate Mobile Number
                      </label>
                      <PhoneInput
                        international
                        defaultCountry="IN"
                        value={formData.phoneNumber2}
                        onChange={(value) =>
                          handleInputChange("phoneNumber2", value || "")
                        }
                        placeholder="Enter alternate phone number"
                        className="add-user-phone-input"
                        style={
                          {
                            "--PhoneInputCountrySelectArrow-color": "#6B7280",
                            "--PhoneInput-color--focus": "#000000",
                          } as React.CSSProperties
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Aadhar Number
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter your 12 digit aadhar number"
                        value={formData.aadhaarNumber}
                        onChange={(e) =>
                          handleInputChange("aadhaarNumber", e.target.value)
                        }
                      />
                      {errors.aadhaarNumber && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.aadhaarNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 5: Passport Number / Driving Licence Number */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Passport Number
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter your passport number"
                        value={formData.passportNumber}
                        onChange={(e) =>
                          handleInputChange("passportNumber", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Driving Licence Number
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter your driving licence number"
                        value={formData.licenceNumber}
                        onChange={(e) =>
                          handleInputChange("licenceNumber", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  {/* Footer Buttons */}
                  <div className="flex items-center justify-end gap-4 pt-2">
                    <button
                      className="h-10 px-8 rounded-[27px] border border-[#4F46E5] text-[#4F46E5] font-semibold"
                      onClick={() => {
                        setIsContactCardExpanded(false);
                        setTimeout(() => {
                          basicInfoCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Previous
                    </button>
                    <button
                      className="h-10 px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold"
                      onClick={() => {
                        setIsJobSalaryBankExpanded(true);
                        setTimeout(() => {
                          jobSalaryCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Skip/ Proceed to next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Job, Salary & Bank Details Card */}

          <div
            ref={jobSalaryCardRef}
            className="bg-white rounded-2xl border border-[#EEF0F4] w-full overflow-hidden mb-7"
          >
            <div
              className="p-8 flex items-center justify-between cursor-pointer"
              style={{ fontFamily: "DM Sans", minHeight: "84px" }}
              onClick={() => setIsJobSalaryBankExpanded((v) => !v)}
            >
              <div className="flex items-center">
                <h3
                  className="text-[17px] font-semibold tracking-[-0.02em] text-black"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  Job, Salary & Bank Details (Optional)
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-[14px] font-medium text-black tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  {isJobSalaryBankExpanded ? "Collapse" : "Expand"}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`${
                    isJobSalaryBankExpanded ? "rotate-180" : ""
                  } transition-transform`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#171717"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
            <div
              className={`collapsible-content ${
                isJobSalaryBankExpanded ? "expanded" : ""
              }`}
            >
              <div className="px-8 pb-8" style={{ fontFamily: "DM Sans" }}>
                <div className="flex flex-col gap-8">
                  {/* Two Column Layout */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Left Column */}
                    <div className="flex flex-col gap-8">
                      {/* Job Title */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Job Title
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter job title"
                          value={formData.jobTitle}
                          onChange={(e) =>
                            handleInputChange("jobTitle", e.target.value)
                          }
                        />
                        {errors.jobTitle && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.jobTitle}
                          </p>
                        )}
                      </div>

                      {/* Remuneration */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Remuneration
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter salary amount"
                          value={formData.remuneration}
                          onChange={(e) =>
                            handleInputChange("remuneration", e.target.value)
                          }
                        />
                        {errors.remuneration && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.remuneration}
                          </p>
                        )}
                      </div>

                      {/* Bank Account Number */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Bank Account Number
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter account number"
                          value={formData.accountNumber}
                          onChange={(e) =>
                            handleInputChange("accountNumber", e.target.value)
                          }
                        />
                        {errors.accountNumber && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.accountNumber}
                          </p>
                        )}
                      </div>

                      {/* Bank Branch */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Bank Branch
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter bank branch"
                          value={formData.branch}
                          onChange={(e) =>
                            handleInputChange("branch", e.target.value)
                          }
                        />
                        {errors.branch && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.branch}
                          </p>
                        )}
                      </div>

                      {/* Bank Linked Mobile Number */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Bank Linked Mobile Number
                        </label>
                        <PhoneInput
                          international
                          defaultCountry="IN"
                          value={formData.accountPhoneNumber}
                          onChange={(value) =>
                            handleInputChange("accountPhoneNumber", value || "")
                          }
                          placeholder="Enter alternate phone number"
                          className="add-user-phone-input"
                          disabled={sameAsPrimaryPhone}
                          style={
                            {
                              "--PhoneInputCountrySelectArrow-color": "#6B7280",
                              "--PhoneInput-color--focus": "#000000",
                            } as React.CSSProperties
                          }
                        />
                        <label className="flex items-center gap-2 mt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sameAsPrimaryPhone}
                            onChange={(e) => {
                              const isChecked = e.target.checked;
                              setSameAsPrimaryPhone(isChecked);
                              if (isChecked) {
                                // Sync with primary phone number
                                handleInputChange(
                                  "accountPhoneNumber",
                                  formData.phoneNumber1
                                );
                              } else {
                                // Clear the input field when unchecked
                                handleInputChange("accountPhoneNumber", "");
                              }
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                          />
                          <span className="text-[14px] text-[#111]">
                            Same as primary phone number
                          </span>
                        </label>
                        {errors.accountPhoneNumber && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.accountPhoneNumber}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="flex flex-col gap-8">
                      {/* Wage Type */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Wage Type
                        </label>
                        <div className="flex flex-wrap gap-3">
                          {(
                            ["Hourly", "Daily", "Weekly", "Monthly"] as const
                          ).map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() =>
                                handleInputChange("wageType", type)
                              }
                              className={`inline-flex items-center justify-center h-10 px-4 rounded-[14px] text-[14px] font-medium transition-colors ${
                                formData.wageType === type
                                  ? "bg-[#EEF2FF] text-[#1E293B] border border-[#EEF2FF]"
                                  : "bg-white text-[#1E293B] border border-[rgba(217,217,217,0.16)]"
                              }`}
                              style={{ fontFamily: "DM Sans" }}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                        {errors.wageType && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.wageType}
                          </p>
                        )}
                      </div>

                      {/* Bank Name */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          Bank Name
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter bank name"
                          value={formData.bankName}
                          onChange={(e) =>
                            handleInputChange("bankName", e.target.value)
                          }
                        />
                        {errors.bankName && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.bankName}
                          </p>
                        )}
                      </div>

                      {/* IFSC Code */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          IFSC Code
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter IFSC of bank"
                          value={formData.ifscCode}
                          onChange={(e) =>
                            handleInputChange("ifscCode", e.target.value)
                          }
                        />
                        {errors.ifscCode && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.ifscCode}
                          </p>
                        )}
                      </div>

                      {/* UPI ID */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[16px] font-semibold text-[#111]">
                          UPI ID
                        </label>
                        <input
                          className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Enter UPI Address"
                          value={formData.upiId}
                          onChange={(e) =>
                            handleInputChange("upiId", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer Buttons */}
                  <div className="flex items-center justify-end gap-4 pt-2">
                    <button
                      className="h-10 px-8 rounded-[27px] border border-[#4F46E5] text-[#4F46E5] font-semibold"
                      onClick={() => {
                        setIsJobSalaryBankExpanded(false);
                        setTimeout(() => {
                          contactCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Previous
                    </button>

                    <button
                      className="h-10 px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold"
                      onClick={() => {
                        setIsAdvanceCreditExpanded(true);
                        setTimeout(() => {
                          advanceCreditCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Skip/ Proceed to next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Advance/Credit Detail Card */}
          <div
            ref={advanceCreditCardRef}
            className="bg-white rounded-2xl border border-[#EEF0F4] w-full mb-7 overflow-hidden"
          >
            <div
              className="p-8 flex items-center justify-between cursor-pointer"
              style={{ fontFamily: "DM Sans", minHeight: "84px" }}
              onClick={() => setIsAdvanceCreditExpanded((v) => !v)}
            >
              <div className="flex items-center">
                <h3
                  className="text-[17px] font-semibold tracking-[-0.02em] text-black"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  Advance/Credit Detail (Optional)
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-[14px] font-medium text-black tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  {isAdvanceCreditExpanded ? "Collapse" : "Expand"}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`${
                    isAdvanceCreditExpanded ? "rotate-180" : ""
                  } transition-transform`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#171717"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
            <div
              className={`collapsible-content ${
                isAdvanceCreditExpanded ? "expanded" : ""
              }`}
            >
              <div className="px-8 pb-8" style={{ fontFamily: "DM Sans" }}>
                <div className="flex flex-col gap-8">
                  {/* Type Selection */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#111]">
                      Type
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {(["Debit", "Credit"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() =>
                            handleInputChange("isDebit", type === "Debit")
                          }
                          className={`inline-flex items-center justify-center h-10 px-4 rounded-[14px] text-[14px] font-medium transition-colors ${
                            formData.isDebit === (type === "Debit")
                              ? "bg-[#EEF2FF] text-[#1E293B] border border-[#EEF2FF]"
                              : "bg-[#EEF2FF] text-[#1E293B] border border-transparent"
                          }`}
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    {errors.isDebit && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.isDebit}
                      </p>
                    )}
                  </div>

                  {/* Opening Balance and Opening Balance Date on same line */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Opening Balance */}
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Opening Balance
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Enter amount given or owed by the employee"
                        value={formData.openingBalance}
                        onChange={(e) =>
                          handleInputChange("openingBalance", e.target.value)
                        }
                      />
                      {errors.openingBalance && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.openingBalance}
                        </p>
                      )}
                    </div>

                    {/* Opening Balance Date */}
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Opening Balance Date
                      </label>
                      <CustomDateInput
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                        placeholder="Select the date"
                        value={formData.openingBalanceDate}
                        onChange={(e) =>
                          handleInputChange(
                            "openingBalanceDate",
                            e.target.value
                          )
                        }
                      />
                      {errors.openingBalanceDate && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.openingBalanceDate}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Footer Buttons */}
                  <div className="flex items-center justify-end gap-4 pt-2">
                    <button
                      className="h-10 px-8 rounded-[27px] border border-[#4F46E5] text-[#4F46E5] font-semibold"
                      onClick={() => {
                        setIsAdvanceCreditExpanded(false);
                        setTimeout(() => {
                          jobSalaryCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Previous
                    </button>
                    <button
                      className="h-10 px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold"
                      onClick={() => {
                        if (validateAdvanceCard()) {
                          setIsLoginCredentialsExpanded(true);
                          setTimeout(() => {
                            loginCredentialsCardRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }, 300);
                        }
                      }}
                    >
                      Skip/ Proceed to next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Login Credentials Card */}
          <div
            ref={loginCredentialsCardRef}
            className="bg-white rounded-2xl border border-[#EEF0F4] w-full overflow-hidden mb-7"
          >
            <div
              className="p-8 flex items-center justify-between cursor-pointer"
              style={{ fontFamily: "DM Sans", minHeight: "84px" }}
              onClick={() => setIsLoginCredentialsExpanded((v) => !v)}
            >
              <div className="flex items-center">
                <h3
                  className="text-[17px] font-semibold tracking-[-0.02em] text-black"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  Login Credentials
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-[14px] font-medium text-black tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans", lineHeight: "20px" }}
                >
                  {isLoginCredentialsExpanded ? "Collapse" : "Expand"}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`${
                    isLoginCredentialsExpanded ? "rotate-180" : ""
                  } transition-transform`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#171717"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
            <div
              className={`collapsible-content ${
                isLoginCredentialsExpanded ? "expanded" : ""
              }`}
            >
              <div className="px-8 pb-8" style={{ fontFamily: "DM Sans" }}>
                <div className="flex flex-col gap-8">
                  {/* Row: Username / Password */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Username */}
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Username
                      </label>
                      <input
                        className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="Username will be the Employee Code"
                        value={formData.employeeCode}
                        disabled
                        readOnly
                      />
                      {errors.username && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.username}
                        </p>
                      )}
                    </div>
                    {/* Password */}
                    <div className="flex flex-col gap-2">
                      <label className="text-[16px] font-semibold text-[#111]">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          className="h-12 w-full rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 pr-12 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                          placeholder="Create a password"
                          value={formData.password}
                          onChange={(e) =>
                            handleInputChange("password", e.target.value)
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#1E293B] hover:text-[#111] transition-colors"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.password}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Secret Key Section */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#111]">
                      Secret Key (Optional)
                    </label>
                    <p
                      className="text-[14px] text-[#64748B] mb-2"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      Extra security code for performing sensitive or
                      admin-level actions during special situations.
                    </p>
                    <input
                      className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] placeholder-[#94A3B8] focus:border-black focus:ring-1 focus:ring-black"
                      placeholder="Enter secret key"
                      value={formData.secretKey}
                      onChange={(e) =>
                        handleInputChange("secretKey", e.target.value)
                      }
                    />
                  </div>

                  {/* Footer Buttons */}
                  <div className="flex items-center justify-end gap-4 pt-2">
                    <button
                      className="h-10 px-8 rounded-[27px] border border-[#4F46E5] text-[#4F46E5] font-semibold"
                      onClick={() => {
                        setIsLoginCredentialsExpanded(false);
                        setTimeout(() => {
                          advanceCreditCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }, 300);
                      }}
                    >
                      Previous
                    </button>
                    <button
                      className="h-10 px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={async () => {
                        if (validateLoginCard()) {
                          setIsAdvanceCreditExpanded(true);
                          await handleUserSubmit();
                        }
                      }}
                      disabled={isSubmittingUser}
                    >
                      {isSubmittingUser ? "Saving..." : "Save and Submit"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Add Role Form - Shown when in Add Role mode */}
      {isAddRoleMode && (
        <>
          {/* Basic Information Card */}
          <div
            className="w-full p-8 bg-white rounded-2xl border border-[#EEF0F4] mb-7"
            style={{ fontFamily: "DM Sans" }}
          >
            <RoleFormBasicInfo
              formData={roleFormData}
              errors={roleErrors}
              onInputChange={handleRoleInputChange}
            />
          </div>

          {/* Role Permissions Card */}
          <div
            className="w-full p-8 bg-white rounded-2xl border border-[#EEF0F4] mb-7"
            style={{ fontFamily: "DM Sans" }}
          >
            <RolePermissions
              formData={roleFormData}
              onPermissionToggle={handlePermissionToggle}
              permissionDefinitions={permissionDefinitions}
              isLoadingPermissions={isLoadingPermissions}
            />

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-4 mt-12">
              <button
                className="h-10 px-8 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold"
                onClick={() => {
                  setIsAddRoleMode(false);
                  setEditingRoleId(null);
                  setRoleFormData({
                    name: "",
                    type: null,
                    description: "",
                    canCreateSubRoles: false,
                    permissionIds: [],
                  });
                  setRoleErrors({});
                }}
                disabled={isSubmittingRole}
                style={{ fontFamily: "DM Sans" }}
              >
                Cancel
              </button>
              <button
                className="h-10 px-4 sm:px-8 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-sm sm:text-base whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleRoleSubmit}
                disabled={isSubmittingRole}
                style={{ fontFamily: "DM Sans" }}
              >
                {isSubmittingRole ? "Saving..." : "Save and Submit"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Styles for PhoneInput Component and focused inputs */}
      <style jsx global>{`
        .add-user-phone-input {
          display: flex;
          align-items: center;
          border: 1px solid transparent;
          border-radius: 14px;
          height: 48px;
          padding: 0 16px;
          background-color: rgba(217, 217, 217, 0.16);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .add-user-phone-input:focus-within {
          border-color: #000000;
          box-shadow: 0 0 0 1px #000000;
        }
        .add-user-phone-input .PhoneInputInput {
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
          height: 100%;
          width: 100%;
          background-color: transparent;
          font-size: 16px;
          color: #1E293B;
          padding-left: 8px;
        }
        .add-user-phone-input .PhoneInputInput:focus {
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .add-user-phone-input .PhoneInputInput::placeholder {
          color: #94A3B8;
        }
        .add-user-phone-input .PhoneInputCountrySelect {
          margin-right: 8px;
        }
        .add-user-phone-input .PhoneInputCountryIcon {
          width: 24px;
          height: 18px;
          border-radius: 5px;
          overflow: hidden;
        }
        .add-user-phone-input .PhoneInputCountryIcon img {
          border-radius: 5px;
        }
        /* General input/select/textarea focus styles for the form */
        .add-user-form input:focus,
        .add-user-form select:focus,
        .add-user-form textarea:focus {
          border-color: #000000 !important;
          box-shadow: 0 0 0 1px #000000 !important;
          outline: none !important;
        }
        .collapsible-content {
          max-height: 0;
          overflow: hidden;
          transition: max-height 0.3s ease-in-out;
        }
        .collapsible-content.expanded {
          max-height: 1200px; /* Adjust if content is taller */
        }
      `}</style>

      {/* Delete Role Confirmation Modal */}
      {roleToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
          onClick={() => setRoleToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl"
            style={{
              width: "432px",
              padding: "32px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              fontFamily: "DM Sans, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-center w-14 h-14 rounded-full bg-[#FFF1F3]">
              <Trash2 className="w-7 h-7 text-[#4F46E5]" />
            </div>
            <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
              Delete role?
            </h2>
            <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#1E293B]">
                {roleToDelete.name}
              </span>
              ?
            </p>
            <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
              This action cannot be undone and may affect users assigned to this
              role.
            </p>
            <div className="flex gap-4 w-full">
              <button
                type="button"
                onClick={() => setRoleToDelete(null)}
                className="flex-1 h-11 rounded-[14px] bg-[#F5F5F5] text-[#64748B] text-[14px] font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!roleToDelete) return;
                  try {
                    await deleteRole(roleToDelete.id);
                    showSnackbar("Role deleted successfully", "success");
                    setRoleToDelete(null);
                    await loadRoles();
                  } catch (error) {
                    const errorMessage =
                      error instanceof Error
                        ? error.message
                        : "Failed to delete role";
                    showSnackbar(errorMessage, "error");
                  }
                }}
                className="flex-1 h-11 rounded-[14px] bg-[#4F46E5] text-white text-[14px] font-semibold transition-colors"
              >
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Deactivate/Activate Confirmation Modal */}
      {userToToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
          onClick={() => setUserToToggle(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl"
            style={{
              width: "432px",
              padding: "32px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              fontFamily: "DM Sans, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mb-6 flex items-center justify-center w-14 h-14 rounded-full ${
                userToToggle.isActive ? "bg-[#FFF1F3]" : "bg-[#F0FDF4]"
              }`}
            >
              {userToToggle.isActive ? (
                <Ban className="w-7 h-7 text-[#4F46E5]" />
              ) : (
                <CheckCircle className="w-7 h-7 text-[#10B981]" />
              )}
            </div>
            <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
              {userToToggle.isActive ? "Deactivate user?" : "Activate user?"}
            </h2>
            <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
              Are you sure you want to{" "}
              {userToToggle.isActive ? "deactivate" : "activate"}{" "}
              <span className="font-semibold text-[#1E293B]">
                {userToToggle.employee?.name || userToToggle.username}
              </span>
              ?
            </p>
            <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
              {userToToggle.isActive
                ? "This user will no longer be able to access the system."
                : "This user will regain access to the system."}
            </p>
            <div className="flex gap-4 w-full">
              <button
                type="button"
                onClick={() => setUserToToggle(null)}
                className="flex-1 h-11 rounded-[14px] bg-[#F5F5F5] text-[#64748B] text-[14px] font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!userToToggle) return;
                  try {
                    if (userToToggle.isActive) {
                      await deactivateUser(userToToggle.id);
                      showSnackbar("User deactivated successfully", "success");
                    } else {
                      await activateUser(userToToggle.id);
                      showSnackbar("User activated successfully", "success");
                    }
                    setUserToToggle(null);
                    await loadUsers();
                  } catch (error) {
                    const errorMessage =
                      error instanceof Error
                        ? error.message
                        : userToToggle.isActive
                        ? "Failed to deactivate user"
                        : "Failed to activate user";
                    showSnackbar(errorMessage, "error");
                  }
                }}
                className={`flex-1 h-11 rounded-[14px] text-white text-[14px] font-semibold transition-colors ${
                  userToToggle.isActive ? "bg-[#4F46E5]" : "bg-[#10B981]"
                }`}
              >
                Yes, {userToToggle.isActive ? "deactivate" : "activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Deactivate/Activate Confirmation Modal */}
      {roleToToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
          onClick={() => setRoleToToggle(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl"
            style={{
              width: "432px",
              padding: "32px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              fontFamily: "DM Sans, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mb-6 flex items-center justify-center w-14 h-14 rounded-full ${
                roleToToggle.isActive ? "bg-[#FFF1F3]" : "bg-[#F0FDF4]"
              }`}
            >
              {roleToToggle.isActive ? (
                <Ban className="w-7 h-7 text-[#4F46E5]" />
              ) : (
                <CheckCircle className="w-7 h-7 text-[#10B981]" />
              )}
            </div>
            <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
              {roleToToggle.isActive ? "Deactivate role?" : "Activate role?"}
            </h2>
            <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
              Are you sure you want to{" "}
              {roleToToggle.isActive ? "deactivate" : "activate"}{" "}
              <span className="font-semibold text-[#1E293B]">
                {roleToToggle.name}
              </span>
              ?
            </p>
            <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
              {roleToToggle.isActive
                ? "This role will no longer be available for assignment."
                : "This role will be available for assignment."}
            </p>
            <div className="flex gap-4 w-full">
              <button
                type="button"
                onClick={() => setRoleToToggle(null)}
                className="flex-1 h-11 rounded-[14px] bg-[#F5F5F5] text-[#64748B] text-[14px] font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!roleToToggle) return;
                  try {
                    await updateRole(roleToToggle.id, {
                      isActive: !roleToToggle.isActive,
                    });
                    showSnackbar(
                      `Role ${
                        roleToToggle.isActive ? "deactivated" : "activated"
                      } successfully`,
                      "success"
                    );
                    setRoleToToggle(null);
                    await loadRoles();
                  } catch (error) {
                    const errorMessage =
                      error instanceof Error
                        ? error.message
                        : "Failed to update role";
                    showSnackbar(errorMessage, "error");
                  }
                }}
                className={`flex-1 h-11 rounded-[14px] text-white text-[14px] font-semibold transition-colors ${
                  roleToToggle.isActive ? "bg-[#4F46E5]" : "bg-[#10B981]"
                }`}
              >
                Yes, {roleToToggle.isActive ? "deactivate" : "activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Snackbar Notification */}
      {snackbar.show && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${
            snackbar.type === "error"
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
            className={`flex-shrink-0 ${
              snackbar.type === "error" ? "text-red-600" : "text-green-600"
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
    </DashboardLayout>
  );
}
