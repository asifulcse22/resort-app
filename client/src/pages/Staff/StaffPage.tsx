import { useEffect, useState, useMemo } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  Phone,
  Briefcase,
  Calendar,
  X,
  Edit2,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import {
  fetchStaff,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  fetchSalaries,
  generatePayroll,
  paySalary,
  type Employee,
  type SalaryRecord,
  type EmployeeInput,
} from "../../services/staff";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const formatDate = (val?: string | null) => {
  if (!val) return "—";
  return new Date(val).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const currentYearMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const emptyEmployeeForm: EmployeeInput = {
  name: "",
  phone: "",
  designation: "Front Desk Officer",
  monthly_salary: 20000,
  status: "active",
};

export default function StaffPage() {
  const [activeTab, setActiveTab] = useState<"roster" | "payroll">("roster");

  // Roster state
  const [staffList, setStaffList] = useState<Employee[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Payroll state
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [accounts, setAccounts] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedMonth, setSelectedMonth] = useState(currentYearMonth());
  const [loadingPayroll, setLoadingPayroll] = useState(false);

  // Modals & alerts
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [empForm, setEmpForm] = useState<EmployeeInput>(emptyEmployeeForm);
  const [savingEmployee, setSavingEmployee] = useState(false);

  // Pay Modal
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState<SalaryRecord | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payAccountId, setPayAccountId] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  async function loadStaff() {
    try {
      setLoadingStaff(true);
      setError("");
      const data = await fetchStaff(search, statusFilter === "all" ? "" : statusFilter);
      setStaffList(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load staff");
    } finally {
      setLoadingStaff(false);
    }
  }

  async function loadPayroll() {
    try {
      setLoadingPayroll(true);
      setError("");
      const res = await fetchSalaries(selectedMonth);
      setSalaries(res.salaries);
      setAccounts(res.accounts);
      if (res.accounts.length > 0 && !payAccountId) {
        setPayAccountId(res.accounts[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payroll");
    } finally {
      setLoadingPayroll(false);
    }
  }

  useEffect(() => {
    loadStaff();
  }, [search, statusFilter]);

  useEffect(() => {
    if (activeTab === "payroll") {
      loadPayroll();
    }
  }, [activeTab, selectedMonth]);

  const rosterStats = useMemo(() => {
    const total = staffList.length;
    const active = staffList.filter((s) => s.status === "active").length;
    const monthlyCommitment = staffList
      .filter((s) => s.status === "active")
      .reduce((sum, s) => sum + Number(s.monthly_salary || 0), 0);
    return { total, active, monthlyCommitment };
  }, [staffList]);

  const payrollStats = useMemo(() => {
    const totalAmount = salaries.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const paidAmount = salaries.reduce((sum, s) => sum + Number(s.paid_amount || 0), 0);
    const dueAmount = totalAmount - paidAmount;
    return { totalAmount, paidAmount, dueAmount };
  }, [salaries]);

  function openAddStaff() {
    setEditingEmployee(null);
    setEmpForm(emptyEmployeeForm);
    setEmployeeModalOpen(true);
  }

  function openEditStaff(emp: Employee) {
    setEditingEmployee(emp);
    setEmpForm({
      name: emp.name,
      phone: emp.phone,
      designation: emp.designation,
      monthly_salary: Number(emp.monthly_salary),
      status: emp.status,
    });
    setEmployeeModalOpen(true);
  }

  async function handleSaveEmployee(e: React.FormEvent) {
    e.preventDefault();
    setSavingEmployee(true);
    setError("");
    setSuccess("");
    try {
      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, empForm);
        setSuccess("Staff details updated successfully!");
      } else {
        await createEmployee(empForm);
        setSuccess("New staff member added to roster!");
      }
      setEmployeeModalOpen(false);
      loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingEmployee(false);
    }
  }

  async function handleDeleteEmployee(emp: Employee) {
    if (!confirm(`Are you sure you want to remove or deactivate "${emp.name}"?`)) return;
    try {
      await deleteEmployee(emp.id);
      setSuccess("Employee updated / removed.");
      loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleGeneratePayroll() {
    try {
      setError("");
      setSuccess("");
      const msg = await generatePayroll(selectedMonth);
      setSuccess(msg);
      loadPayroll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate payroll");
    }
  }

  function openPaySalaryModal(sal: SalaryRecord) {
    setSelectedSalary(sal);
    const due = Number(sal.amount) - Number(sal.paid_amount);
    setPayAmount(due > 0 ? due : 0);
    setPayNotes(`Salary for ${selectedMonth}`);
    setPayModalOpen(true);
  }

  async function handleDisburseSalary(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSalary) return;
    setSubmittingPayment(true);
    setError("");
    setSuccess("");
    try {
      await paySalary({
        salary_id: selectedSalary.id,
        pay_amount: payAmount,
        account_id: payAccountId,
        notes: payNotes,
      });
      setSuccess(`Salary payment of ${money(payAmount)} to ${selectedSalary.employee_name} successful.`);
      setPayModalOpen(false);
      loadPayroll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment disbursement failed");
    } finally {
      setSubmittingPayment(false);
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <Briefcase size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[#174D35]">Staff & Salary Management</h1>
              <p className="text-sm text-gray-500">Phase 4: Employee directory, payroll sheets & disbursement</p>
            </div>
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex rounded-xl border border-[#E1E9DF] bg-white p-1">
          <button
            onClick={() => setActiveTab("roster")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "roster"
                ? "bg-[#236B45] text-white shadow-xs"
                : "text-gray-600 hover:text-[#174D35]"
            }`}
          >
            Staff Roster
          </button>
          <button
            onClick={() => setActiveTab("payroll")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "payroll"
                ? "bg-[#236B45] text-white shadow-xs"
                : "text-gray-600 hover:text-[#174D35]"
            }`}
          >
            Monthly Payroll
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {/* ================= ROSTER TAB ================= */}
      {activeTab === "roster" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Total Resort Staff</span>
              <p className="mt-2 text-2xl font-bold text-[#174D35]">{rosterStats.total}</p>
              <p className="mt-1 text-xs text-gray-400">{rosterStats.active} currently active</p>
            </div>

            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Active Staff</span>
              <p className="mt-2 text-2xl font-bold text-emerald-700">{rosterStats.active}</p>
              <p className="mt-1 text-xs text-gray-400">On active duty</p>
            </div>

            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Monthly Payroll Obligation</span>
              <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(rosterStats.monthlyCommitment)}</p>
              <p className="mt-1 text-xs text-gray-400">Total salaries per month</p>
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search staff by name, phone, designation..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-[#DCE6DA] bg-[#F5F7F1]/50 py-2 pl-10 pr-4 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#DCE6DA] bg-white px-3 py-2 text-xs font-medium text-gray-700"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
              <button
                onClick={openAddStaff}
                className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#174D35]"
              >
                <Plus size={16} /> Add Employee
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
                  <tr>
                    <th className="px-5 py-3.5">Employee Name</th>
                    <th className="px-5 py-3.5">Designation</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5 text-right">Monthly Salary</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9DF]">
                  {loadingStaff ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                        Loading employee roster...
                      </td>
                    </tr>
                  ) : staffList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        No employees found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    staffList.map((emp) => (
                      <tr key={emp.id} className="hover:bg-[#F5F7F1]/60">
                        <td className="px-5 py-3.5 font-medium text-[#174D35]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E9DFC8] font-bold text-[#174D35]">
                              {emp.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-[#174D35]">{emp.name}</p>
                              <p className="text-xs text-gray-400">Joined: {formatDate(emp.joining_date)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-gray-700">
                          <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                            {emp.designation}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-gray-600">
                          <span className="flex items-center gap-1">
                            <Phone size={12} className="text-gray-400" /> {emp.phone}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#174D35]">
                          {money(emp.monthly_salary)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              emp.status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {emp.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditStaff(emp)}
                              title="Edit Employee"
                              className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteEmployee(emp)}
                              title="Deactivate / Remove"
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= PAYROLL TAB ================= */}
      {activeTab === "payroll" && (
        <>
          {/* Payroll stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Total Month Obligation</span>
              <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(payrollStats.totalAmount)}</p>
              <p className="mt-1 text-xs text-gray-400">Month: {selectedMonth}</p>
            </div>

            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Salaries Disbursed</span>
              <p className="mt-2 text-2xl font-bold text-emerald-700">{money(payrollStats.paidAmount)}</p>
              <p className="mt-1 text-xs text-gray-400">Total paid</p>
            </div>

            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <span className="text-sm font-medium text-gray-500">Pending / Unpaid Salaries</span>
              <p className="mt-2 text-2xl font-bold text-amber-700">{money(payrollStats.dueAmount)}</p>
              <p className="mt-1 text-xs text-gray-400">Remaining to disburse</p>
            </div>
          </div>

          {/* Month control and generate button */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[#174D35]">Select Salary Month:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-[#DCE6DA] bg-[#F5F7F1] px-3 py-1.5 text-xs font-semibold text-[#174D35]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={loadPayroll}
                className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingPayroll ? "animate-spin" : ""} /> Refresh
              </button>
              <button
                onClick={handleGeneratePayroll}
                className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#174D35]"
              >
                <Calendar size={14} /> Generate Payroll Sheet
              </button>
            </div>
          </div>

          {/* Payroll Sheet Table */}
          <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Designation</th>
                    <th className="px-5 py-3.5 text-right">Base Salary</th>
                    <th className="px-5 py-3.5 text-right">Paid Amount</th>
                    <th className="px-5 py-3.5 text-right">Due Amount</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-center">Disburse</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9DF]">
                  {loadingPayroll ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-400">
                        <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                        Loading payroll sheet...
                      </td>
                    </tr>
                  ) : salaries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-500">
                        No payroll sheet generated for {selectedMonth}. Click "Generate Payroll Sheet" above to auto-create entries for active staff.
                      </td>
                    </tr>
                  ) : (
                    salaries.map((sal) => {
                      const due = Number(sal.amount) - Number(sal.paid_amount);
                      return (
                        <tr key={sal.id} className="hover:bg-[#F5F7F1]/60">
                          <td className="px-5 py-3.5 font-medium text-[#174D35]">
                            {sal.employee_name}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-gray-600">
                            {sal.designation}
                          </td>
                          <td className="px-5 py-3.5 text-right font-medium text-gray-800">
                            {money(sal.amount)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">
                            {money(sal.paid_amount)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold text-amber-700">
                            {money(due > 0 ? due : 0)}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                sal.status === "paid"
                                  ? "bg-green-100 text-green-700"
                                  : sal.status === "partial"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {sal.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            {sal.status === "paid" ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                <CheckCircle2 size={14} /> Completed
                              </span>
                            ) : (
                              <button
                                onClick={() => openPaySalaryModal(sal)}
                                className="rounded-lg bg-[#236B45] px-3 py-1 text-xs font-semibold text-white hover:bg-[#174D35]"
                              >
                                Pay Salary
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Employee Modal */}
      {employeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">
                {editingEmployee ? "Edit Employee Roster" : "Add New Employee"}
              </h3>
              <button onClick={() => setEmployeeModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Employee Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kamal Hossain"
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="+8801700112233"
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Designation / Role *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Front Desk Officer, Head Chef, Housekeeper"
                  value={empForm.designation}
                  onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Monthly Salary (BDT) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={empForm.monthly_salary}
                  onChange={(e) => setEmpForm({ ...empForm, monthly_salary: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Status</label>
                <select
                  value={empForm.status}
                  onChange={(e) => setEmpForm({ ...empForm, status: e.target.value as "active" | "inactive" })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEmployeeModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmployee}
                  className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                >
                  {savingEmployee ? "Saving..." : editingEmployee ? "Update Employee" : "Add to Roster"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disburse Salary Modal */}
      {payModalOpen && selectedSalary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#174D35]">Disburse Salary</h3>
                <p className="text-xs text-gray-500">Record payroll payment to employee</p>
              </div>
              <button onClick={() => setPayModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleDisburseSalary} className="mt-4 space-y-4">
              <div className="rounded-xl bg-[#F5F7F1] p-3 text-xs">
                <p className="font-semibold text-[#174D35]">{selectedSalary.employee_name} ({selectedSalary.designation})</p>
                <p className="text-gray-500">Month: {selectedSalary.salary_month.slice(0, 7)} | Total: {money(selectedSalary.amount)} | Already Paid: {money(selectedSalary.paid_amount)}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Payment Amount (BDT) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={Number(selectedSalary.amount) - Number(selectedSalary.paid_amount)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm font-bold text-[#174D35] focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Disburse From Account *</label>
                <select
                  required
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-gray-400">Expense transaction will be logged automatically.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Notes / Cheque / Ref</label>
                <input
                  type="text"
                  placeholder="e.g. Bank transfer reference #12345"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                >
                  {submittingPayment ? "Processing..." : `Confirm Payment of ${money(payAmount)}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
