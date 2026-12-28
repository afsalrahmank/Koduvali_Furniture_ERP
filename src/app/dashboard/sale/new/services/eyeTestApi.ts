import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface CreateEyeTestRequest {
  invoiceId?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  doctorName: string;
  doctorId?: string;
  testDate?: string;
  rightSphere?: number;
  rightCylinder?: number;
  rightAxis?: number;
  rightVision?: string;
  rightAddSphere?: number;
  rightAddCylinder?: number;
  rightAddAxis?: number;
  rightAddVision?: string;
  rightAddPd?: number;
  leftSphere?: number;
  leftCylinder?: number;
  leftAxis?: number;
  leftVision?: string;
  leftAddSphere?: number;
  leftAddCylinder?: number;
  leftAddAxis?: number;
  leftAddVision?: string;
  leftAddPd?: number;
  pdRight?: number;
  pdLeft?: number;
  pdNear?: number;
  glassType?: string;
  purpose?: string;
  diagnosis?: string;
  nextVisitDate?: string;
  notes?: string;
}

export async function createEyeTest(payload: CreateEyeTestRequest) {
  const response = await authenticatedFetch(`${API_BASE_URL}/eye-test`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create eye test: ${response.status}`
    );
  }

  return response.json();
}

export type UpdateEyeTestRequest = Partial<Omit<CreateEyeTestRequest, "invoiceId" | "customerId" | "customerName">>;

export async function updateEyeTest(id: string, payload: UpdateEyeTestRequest) {
  const response = await authenticatedFetch(`${API_BASE_URL}/eye-test/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update eye test: ${response.status}`
    );
  }

  return response.json();
}