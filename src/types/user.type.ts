export type UserLevel = "L1" | "L2" | "L3";

export interface UserResponseDTO {
  id: string;
  username: string;
  email: string;
  role: string;
  level: string | null;
  is_active: boolean;
  is_available: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateStaffDTO {
  username: string;
  email: string;
  password: string;
  role: string;
  level?: string | null;
}

export interface UserQueryDTO {
  page: number;
  limit: number;
  role?: string;
  level?: string;
  is_active?: boolean;
  search?: string;
}

export interface ChangeAvailabilityDTO {
  available: boolean;
}

export interface UpdateUserDTO {
  username?: string;
  email?: string;
export interface UserSummary {
  total_user: number
  total_admin: number
  total_agent: number
  total_customer: number

}
