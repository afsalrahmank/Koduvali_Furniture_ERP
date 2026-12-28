import { authenticatedFetch } from "@/lib/auth";
import {
  Role,
  CreateRoleRequest,
  UpdateRoleRequest,
} from "../types/apiTypes";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

/**
 * Fetches all roles
 * @returns Promise with array of roles
 */
export async function fetchRoles(): Promise<Role[]> {
  const response = await authenticatedFetch(`${API_BASE_URL}/hrm/roles`, {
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
      errorData.message || `Failed to fetch roles: ${response.statusText}`
    );
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [data];
}

/**
 * Fetches a role by ID
 * @param id - Role ID
 * @returns Promise with role data including permissions
 */
export async function fetchRoleById(id: string): Promise<Role> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/${id}`,
    {
      method: "GET",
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
      throw new Error("Role not found");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch role: ${response.statusText}`
    );
  }

  const data: Role = await response.json();
  return data;
}

/**
 * Creates a new role
 * @param roleData - Role creation data
 * @returns Promise with created role response
 */
export async function createRole(roleData: CreateRoleRequest): Promise<Role> {
  const response = await authenticatedFetch(`${API_BASE_URL}/hrm/roles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(roleData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    if (response.status === 400) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join(", ")
        : errorData.message || "Invalid role data";
      throw new Error(message);
    }
    if (response.status === 409) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Role name already exists");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create role: ${response.statusText}`
    );
  }

  const data: Role = await response.json();
  return data;
}

/**
 * Updates an existing role
 * @param id - Role ID to update
 * @param roleData - Updated role data
 * @returns Promise with updated role response
 */
export async function updateRole(
  id: string,
  roleData: UpdateRoleRequest
): Promise<Role> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/${id}`,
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
      throw new Error("Role not found");
    }
    if (response.status === 400) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join(", ")
        : errorData.message || "Invalid role data";
      throw new Error(message);
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update role: ${response.statusText}`
    );
  }

  const data: Role = await response.json();
  return data;
}

/**
 * Deletes a role
 * @param id - Role ID to delete
 * @returns Promise with success message
 */
export async function deleteRole(id: string): Promise<{ message: string }> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/${id}`,
    {
      method: "DELETE",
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
      throw new Error("Role not found");
    }
    if (response.status === 409) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
          "Cannot delete role. It may be assigned to users."
      );
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to delete role: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

