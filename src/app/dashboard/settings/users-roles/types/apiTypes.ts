// API Type Definitions for Users & Roles

import { RoleType } from "./roleTypes";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// User Types
export interface Employee {
  id: string;
  name: string;
  employeeCode: string;
  email?: string;
  phoneNumber1?: string;
  phoneNumber2?: string;
  gender?: "male" | "female" | "other";
  dateOfJoin?: string;
  dateOfBirth?: string;
  address?: string;
  place?: string;
  state?: string;
  pincode?: string;
  qualification?: string;
  bloodGroup?: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  licenceNumber?: string;
  jobTitle?: string;
  wageType?: "Hourly" | "Daily" | "Weekly" | "Monthly";
  remuneration?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  openingBalance?: string;
  isDebit?: boolean;
  openingBalanceDate?: string;
  [key: string]: unknown;
}

export interface Role {
  id: string;
  name: string;
  type: RoleType;
  description?: string;
  isActive?: boolean;
  canCreateSubRoles?: boolean;
  storeId?: string;
  createdAt?: string;
  updatedAt?: string;
  rolePermissions?: RolePermission[];
}

export interface RolePermission {
  id: string;
  permission: {
    id: string;
    name: string;
    displayName?: string;
    category?: string;
    subcategory?: string | null;
  };
}

export interface PermissionDefinition {
  id: string;
  name: string;
  displayName?: string;
  category: string;
  subcategory?: string | null;
  description?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  username: string;
  counterCode?: string;
  isActive: boolean;
  storeId?: string;
  employeeId: string;
  roleId: string;
  role?: Role;
  employee?: Employee;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserListResponse {
  data: User[];
  pagination?: PaginationMeta;
}

export interface CreateUserRequest {
  employeeId: string;
  roleId: string;
  username: string;
  password: string;
  counterCode?: string;
}

export interface CreateEmployeeCompleteRequest {
  name: string;
  employeeCode: string;
  phoneNumber1: string;
  phoneNumber2?: string;
  gender: "male" | "female" | "other";
  email?: string;
  address?: string;
  place?: string;
  pincode?: string;
  state?: string;
  qualification?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  licenceNumber?: string;
  jobTitle: string;
  dateOfJoin: string;
  wageType: "hourly" | "daily" | "weekly" | "monthly";
  remuneration: number;
  openingBalance?: number;
  isDebit?: boolean;
  openingBalanceDate?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  roleId: string;
  username: string;
  password: string;
  counterCode?: string;
}

export interface CreateEmployeeCompleteResponse {
  employee: {
    id: string;
    name: string;
    employeeCode: string;
    employeeId: string;
    phoneNumber1: string;
    gender: string;
    jobTitle: string;
    dateOfJoin: string;
    wageType: string;
    remuneration: number;
    email?: string;
    storeId?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  hrmUser: {
    id: string;
    username: string;
    counterCode?: string;
    isActive: boolean;
    storeId?: string;
    employeeId: string;
    roleId: string;
    createdAt?: string;
    updatedAt?: string;
  };
}

export interface UpdateUserRoleRequest {
  roleId: string;
}

export interface UpdateUserPasswordRequest {
  password: string;
}

// Role Types
export interface CreateRoleRequest {
  name: string;
  type: RoleType;
  description: string;
  canCreateSubRoles: boolean;
}

export interface UpdateRoleRequest {
  name?: string;
  type?: RoleType;
  description?: string;
  isActive?: boolean;
  canCreateSubRoles?: boolean;
}

export interface AssignPermissionsRequest {
  permissionIds: string[];
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  [key: string]: unknown;
}

// Fetch Users Params
export interface FetchUsersParams {
  search?: string;
  page?: number;
  limit?: number;
  roleId?: string;
  isActive?: boolean;
}

