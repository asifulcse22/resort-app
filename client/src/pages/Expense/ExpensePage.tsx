
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Plus,
  Search,
  Download,
  RefreshCw,
  CalendarDays,
  Receipt,
  TrendingDown,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2
} from "lucide-react";

import {
  createExpense,
  fetchExpenses,
  fetchExpenseOptions,
  type Expense,
  type ExpenseOptions
} from "../../services/expense";

const today = new Date().toISOString().split("T")[0];

const money = (value: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

export default function ExpensePage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [options, setOptions] = useState<ExpenseOptions>({
    categories: [],
    accounts: []
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    category_id: "",
    account_id: "",
    amount: "",
    description: "",
    payment_date: today
  });

  const loadOptions = useCallback(async () => {
    const data = await fetchExpenseOptions();
    setOptions(data);
  }, []);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await fetchExpenses({
        page,
        limit,
        search: search.trim(),
        from,
        to
      });

      setExpenses(result.data);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load expenses"
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, from, to]);

  useEffect(() => {
    loadOptions().catch((err) => {
      setError(
        err instanceof Error ? err.message : "Failed to load options"
      );
    });
  }, [loadOptions]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadExpenses();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [loadExpenses]);

  const currentPageTotal = useMemo(
    () => expenses.reduce((sum, item) => sum + Number(item.amount), 0),
    [expenses]
  );

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const resetForm = () => {
    setForm({
      category_id: "",
      account_id: "",
      amount: "",
      description: "",
      payment_date: today
    });
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.category_id || !form.account_id || !form.amount) {
      setError("Please complete all required fields.");
      return;
    }

    if (Number(form.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    setSaving(true);

    try {
      await createExpense({
        category_id: Number(form.category_id),
        account_id: Number(form.account_id),
        amount: Number(form.amount),
        description: form.description.trim(),
        payment_date: form.payment_date
      });

      setShowModal(false);
      resetForm();
      setPage(1);
      setSearch("");
      setFrom("");
      setTo("");
      setSuccess("Expense added successfully.");

      // Refresh after the new record is saved.
      const result = await fetchExpenses({
        page: 1,
        limit
      });
      setExpenses(result.data);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add expense"
      );
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    if (!expenses.length) {
      setError("There are no expenses to export.");
      return;
    }

    const headers = [
      "Reference",
      "Date",
      "Category",
      "Account",
      "Amount",
      "Description",
      "Created By"
    ];

    const rows = expenses.map((item) => [
      item.reference_no,
      item.payment_date,
      item.category_name,
      item.account_name,
      item.amount,
      item.description || "",
      item.created_by_name || ""
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `resort360-expenses-${today}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#6D9B50]">
            <Wallet size={15} />
            Resort360 / Finance
          </div>

          <h1 className="text-2xl font-bold text-[#174D35] md:text-3xl">
            Expense Management
          </h1>

          <p className="mt-1 text-sm text-[#748477]">
            Track and manage all resort expenses in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadExpenses}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E1E9DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#174D35] hover:bg-[#F5F7F1] disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E1E9DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#174D35] hover:bg-[#F5F7F1]"
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            onClick={() => {
              setError("");
              setSuccess("");
              setShowModal(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#236B45]"
          >
            <Plus size={18} />
            Add Expense
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {success}
          <button
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#748477]">
                Expense in Current Page
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#174D35]">
                {money(currentPageTotal)}
              </h2>
              <p className="mt-1 text-xs text-[#8A988C]">
                Sum of currently displayed records
              </p>
            </div>

            <div className="rounded-xl bg-[#FCEEE8] p-3 text-[#B96C43]">
              <TrendingDown size={25} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#748477]">
                Matching Transactions
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#174D35]">
                {total}
              </h2>
              <p className="mt-1 text-xs text-[#8A988C]">
                Records matching current filters
              </p>
            </div>

            <div className="rounded-xl bg-[#F5F7F1] p-3 text-[#367C78]">
              <Receipt size={25} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A988C]"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search reference, category, account..."
              className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#6D9B50] focus:ring-2 focus:ring-[#6D9B50]/10"
            />
          </div>

          <div className="relative">
            <CalendarDays
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A988C]"
            />
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-9 pr-2 text-sm text-[#526454] outline-none focus:border-[#6D9B50]"
            />
          </div>

          <div className="relative">
            <CalendarDays
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A988C]"
            />
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-9 pr-2 text-sm text-[#526454] outline-none focus:border-[#6D9B50]"
            />
          </div>
        </div>
      </div>

      {/* Expense Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E1E9DF] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#174D35]">
              Expense Transactions
            </h2>
            <p className="mt-1 text-xs text-[#8A988C]">
              Showing {expenses.length} of {total} records on this page
            </p>
          </div>

          <span className="rounded-lg bg-[#F5F7F1] px-3 py-1.5 text-xs font-semibold text-[#367C78]">
            {total} Records
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#748477]">
            <Loader2 size={22} className="animate-spin text-[#236B45]" />
            Loading expenses...
          </div>
        ) : expenses.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 rounded-2xl bg-[#F5F7F1] p-4 text-[#6D9B50]">
              <Receipt size={32} />
            </div>
            <h3 className="font-bold text-[#174D35]">
              No expenses found
            </h3>
            <p className="mt-1 text-sm text-[#8A988C]">
              Add your first expense or change the search filters.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setFrom("");
                setTo("");
                setPage(1);
              }}
              className="mt-4 text-sm font-semibold text-[#236B45] hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-[#F5F7F1] text-xs uppercase tracking-wide text-[#748477]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Account</th>
                    <th className="px-5 py-4 text-right font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Created By</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EDF1E9]">
                  {expenses.map((item) => (
                    <tr key={item.id} className="transition hover:bg-[#FAFBF8]">
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="font-semibold text-[#236B45]">
                          {item.reference_no}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#526454]">
                        {formatDate(item.payment_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg bg-[#FCEEE8] px-2.5 py-1 text-xs font-semibold text-[#A65D38]">
                          {item.category_name}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#526454]">
                        {item.account_name}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-[#B96C43]">
                        -{money(item.amount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#748477]">
                        {item.created_by_name || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E1E9DF] px-5 py-4 sm:flex-row">
              <p className="text-xs text-[#748477]">
                Page {page} of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-[#E1E9DF] p-2 text-[#174D35] hover:bg-[#F5F7F1] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="min-w-8 text-center text-sm font-semibold text-[#174D35]">
                  {page}
                </span>

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-[#E1E9DF] p-2 text-[#174D35] hover:bg-[#F5F7F1] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add Expense Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#10291D]/50 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowModal(false);
            }
          }}
        >
          <div className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#174D35] px-5 py-4 text-white">
              <div>
                <h2 className="text-lg font-bold">Add New Expense</h2>
                <p className="mt-1 text-xs text-white/75">
                  Record a resort expense
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    Expense Category *
                  </label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(event) =>
                      setForm({ ...form, category_id: event.target.value })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  >
                    <option value="">Select category</option>
                    {options.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    Payment Account *
                  </label>
                  <select
                    required
                    value={form.account_id}
                    onChange={(event) =>
                      setForm({ ...form, account_id: event.target.value })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  >
                    <option value="">Select account</option>
                    {options.accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    Amount (BDT) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({ ...form, amount: event.target.value })
                    }
                    placeholder="Enter amount"
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    Payment Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.payment_date}
                    onChange={(event) =>
                      setForm({ ...form, payment_date: event.target.value })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#526454]">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Write expense details..."
                  className="w-full resize-none rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#EDF1E9] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-[#E1E9DF] px-5 py-3 text-sm font-semibold text-[#526454] hover:bg-[#F5F7F1] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#174D35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#236B45] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Save Expense
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
