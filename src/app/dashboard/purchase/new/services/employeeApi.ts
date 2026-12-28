import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface Employee {
  id: string;
  name: string;
  employeeCode: string;
  employeeId: string;
  jobTitle?: string;
  phoneNumber1?: string;
  email?: string;
}

/**
 * Searches employees by name, employee code, or job title
 * @param searchQuery - Search term (name, employee code, or job title)
 * @returns Promise with array of employees
 */
export async function searchEmployees(
  searchQuery: string
): Promise<Employee[]> {
  if (!searchQuery.trim()) {
    return [];
  }

  try {
    const queryParams = new URLSearchParams();
    queryParams.append("q", searchQuery.trim());

    const url = `${API_BASE_URL}/hrm/employees/search?${queryParams.toString()}`;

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
      const errorData = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      throw new Error(
        errorData.message || `Failed to search employees: ${response.statusText}`
      );
    }

    const data: Employee[] = await response.json();
    return data;
  } catch (error) {
    console.error("Error searching employees:", error);
    throw error;
  }
}
