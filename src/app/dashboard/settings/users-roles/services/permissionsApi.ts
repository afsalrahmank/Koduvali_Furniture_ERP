import { authenticatedFetch } from "@/lib/auth";
import { AssignPermissionsRequest, PermissionDefinition } from "../types/apiTypes";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

/**
 * Fetches the full permission catalog.
 */
export async function fetchPermissions(): Promise<PermissionDefinition[]> {
  const response = await authenticatedFetch(`${API_BASE_URL}/hrm/permissions`, {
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
      errorData.message || `Failed to fetch permissions: ${response.statusText}`
    );
  }

  const data = await response.json();
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

/**
 * Assigns permissions to a role
 * @param roleId - Role ID to assign permissions to
 * @param permissionData - Permission IDs to assign
 * @returns Promise with success message or updated role
 */
export async function assignPermissionsToRole(
  roleId: string,
  permissionData: AssignPermissionsRequest
): Promise<{ message?: string; [key: string]: unknown }> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/${roleId}/permissions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(permissionData),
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
        : errorData.message || "Invalid permission data";
      throw new Error(message);
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to assign permissions: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

