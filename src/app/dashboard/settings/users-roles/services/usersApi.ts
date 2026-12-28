import { authenticatedFetch } from "@/lib/auth";
import {
  User,
  UserListResponse,
  CreateUserRequest,
  CreateEmployeeCompleteRequest,
  CreateEmployeeCompleteResponse,
  UpdateUserRoleRequest,
  UpdateUserPasswordRequest,
  FetchUsersParams,
} from "../types/apiTypes";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

/**
 * Fetches all users with their roles
 * @param params - Optional search, pagination, and filter parameters
 * @returns Promise with users list and pagination metadata
 */
export async function fetchUsers(
  params?: FetchUsersParams
): Promise<UserListResponse> {
  const queryParams = new URLSearchParams();
  if (params?.search) queryParams.append("search", params.search);
  if (params?.page) queryParams.append("page", String(params.page));
  if (params?.limit) queryParams.append("limit", String(params.limit));
  if (params?.roleId) queryParams.append("roleId", params.roleId);
  if (params?.isActive !== undefined)
    queryParams.append("isActive", String(params.isActive));

  const url = `${API_BASE_URL}/hrm/roles/users/with-roles${
    queryParams.toString() ? `?${queryParams.toString()}` : ""
  }`;

  const response = await authenticatedFetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch users: ${response.statusText}`
    );
  }

  const data = await response.json();

  // Handle both paginated and non-paginated responses
  if (Array.isArray(data)) {
    return {
      data,
      pagination: {
        page: params?.page || 1,
        limit: params?.limit || data.length,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  // If response has pagination structure
  if (data.data && data.pagination) {
    return data as UserListResponse;
  }

  // Fallback: wrap array response
  return {
    data: Array.isArray(data) ? data : [data],
    pagination: {
      page: params?.page || 1,
      limit: params?.limit || 10,
      total: Array.isArray(data) ? data.length : 1,
      totalPages: 1,
    },
  };
}

/**
 * Creates a new user by assigning a role to an employee
 * @param userData - User creation data
 * @returns Promise with created user response
 */
export async function createUser(userData: CreateUserRequest): Promise<User> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/assign`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(userData),
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 400) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join(", ")
        : errorData.message || "Invalid user data";
      throw new Error(message);
    }
    if (response.status === 409) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || "Username or employee already exists"
      );
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create user: ${response.statusText}`
    );
  }

  const data: User = await response.json();
  return data;
}

/**
 * Creates a new employee and HRM user in a single request
 * @param employeeData - Complete employee and user creation data
 * @returns Promise with created employee and hrmUser response
 */
export async function createEmployeeComplete(
  employeeData: CreateEmployeeCompleteRequest
): Promise<CreateEmployeeCompleteResponse> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/employees/complete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(employeeData),
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 400) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join(", ")
        : errorData.message || "Invalid employee data";
      throw new Error(message);
    }
    if (response.status === 409) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || "Employee code or username already exists"
      );
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create employee: ${response.statusText}`
    );
  }

  const data: CreateEmployeeCompleteResponse = await response.json();
  return data;
}

/**
 * Updates a user's role
 * @param userId - User ID to update
 * @param roleData - New role data
 * @returns Promise with updated user response
 */
export async function updateUserRole(
  userId: string,
  roleData: UpdateUserRoleRequest
): Promise<User> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/users/${userId}/role`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(roleData),
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 404) {
      throw new Error("User not found");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update user role: ${response.statusText}`
    );
  }

  const data: User = await response.json();
  return data;
}

/**
 * Updates a user's password
 * @param userId - User ID to update
 * @param passwordData - New password data
 * @returns Promise with success message
 */
export async function updateUserPassword(
  userId: string,
  passwordData: UpdateUserPasswordRequest
): Promise<{ message: string }> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/users/${userId}/password`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(passwordData),
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 404) {
      throw new Error("User not found");
    }
    if (response.status === 400) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Invalid password data");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update password: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

/**
 * Deactivates a user
 * @param userId - User ID to deactivate
 * @returns Promise with success message
 */
export async function deactivateUser(
  userId: string
): Promise<{ message: string }> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/users/${userId}/deactivate`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 404) {
      throw new Error("User not found");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to deactivate user: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

/**
 * Activates a user
 * @param userId - User ID to activate
 * @returns Promise with success message
 */
export async function activateUser(
  userId: string
): Promise<{ message: string }> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/users/${userId}/activate`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 404) {
      throw new Error("User not found");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to activate user: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}
