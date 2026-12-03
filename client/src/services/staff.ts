import { API_URL, safeFetchJson } from "./api";

export interface Employee {
  id: string;
  name: string;
  phone: string;
  designation: string;
  monthly_salary: number;
  joining_date?: string | null;
  status: "active" | "inactive";
  created_at: string;
  total_salary_records?: number;
  total_paid_salaries?: number;
}

export interface SalaryRecord {
  id: string;
  employee_id: string;
  salary_month: string;
  amount: number;
  paid_amount: number;
  status: "unpaid" | "partial" | "paid";
  created_at: string;
  employee_name: string;
  designation: string;
  phone: string;
  employee_status: string;
}

export interface EmployeeInput {
  name: string;
  phone: string;
  designation: string;
  monthly_salary: number;
  joining_date?: string;
  status?: "active" | "inactive";
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchStaff(search = "", status = ""): Promise<Employee[]> {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (status) params.append("status", status);

  const res = await fetch(`${API_URL}/staff?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: Employee[] }>(res, "Failed to load staff");
  return data.data;
}

export async function createEmployee(payload: EmployeeInput): Promise<Employee> {
  const res = await fetch(`${API_URL}/staff`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Employee }>(res, "Failed to add employee");
  return data.data;
}

export async function updateEmployee(id: string, payload: EmployeeInput): Promise<Employee> {
  const res = await fetch(`${API_URL}/staff/${id}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Employee }>(res, "Failed to update employee");
  return data.data;
}

export async function deleteEmployee(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/staff/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  await safeFetchJson<any>(res, "Failed to delete employee");
}

export async function fetchSalaries(month = ""): Promise<{ salaries: SalaryRecord[]; accounts: Array<{ id: string; name: string }> }> {
  const params = new URLSearchParams();
  if (month) params.append("month", month);

  const res = await fetch(`${API_URL}/staff/payroll/sheet?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: SalaryRecord[]; accounts: Array<{ id: string; name: string }> }>(res, "Failed to load payroll");
  return { salaries: data.data, accounts: data.accounts };
}

export async function generatePayroll(month: string): Promise<string> {
  const res = await fetch(`${API_URL}/staff/payroll/generate`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ month }),
  });
  const data = await safeFetchJson<{ success: boolean; message: string }>(res, "Failed to generate payroll");
  return data.message;
}

export async function paySalary(payload: { salary_id: string; pay_amount: number; account_id: string; notes?: string }) {
  const res = await fetch(`${API_URL}/staff/payroll/pay`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  return await safeFetchJson<any>(res, "Salary payment failed");
}
