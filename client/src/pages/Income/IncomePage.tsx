
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Wallet,
  Plus,
  Search,
  CalendarDays,
  ArrowDownToLine,
  TrendingUp,
  X,
  RefreshCw,
  ReceiptText,
  Banknote,
} from "lucide-react";
import {
  createIncome,
  fetchIncome,
  fetchIncomeOptions,
  type Income,
  type IncomeOptions,
} from "../../services/income";

const money = (value: string | number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function IncomePage() {
  const [items, setItems] = useState<Income[]>([]);
  const [options, setOptions] = useState<IncomeOptions>({
    categories: [],
    accounts: [],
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
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    category_id: "",
    account_id: "",
    amount: "",
    description: "",
    payment_date: new Date().toISOString().slice(0, 16),
  });

  const loadOptions = async () => {
    try {
      const data = await fetchIncomeOptions();
      setOptions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Options could not load");
    }
  };

  const loadIncome = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await fetchIncome({
        page,
        limit: 10,
        search,
        from,
        to,
      });

      setItems(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Income could not load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOptions();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadIncome();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [page, search, from, to]);

  const pageIncome = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.amount), 0),
    [items]
  );

  const resetForm = () => {
    setForm({
      category_id: "",
      account_id: "",
      amount: "",
      description: "",
      payment_date: new Date().toISOString().slice(0, 16),
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const paymentDate = new Date(form.payment_date).toISOString();

      await createIncome({
        category_id: Number(form.category_id),
        account_id: Number(form.account_id),
        amount: Number(form.amount),
        description: form.description.trim(),
        payment_date: paymentDate,
      });

      setSuccess("Income successfully recorded.");
      setModalOpen(false);
      resetForm();
      setPage(1);

      await loadIncome();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Income could not save");
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      "Reference",
      "Category",
      "Account",
      "Amount",
      "Payment Date",
      "Description",
    ];

    const rows = items.map((item) => [
      item.reference_no,
      item.category_name,
      item.account_name,
      item.amount,
      dateLabel(item.payment_date),
      item.description || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resort360-income.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#6D9B50]">
            FINANCIAL MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#174D35]">
            Income Management
          </h1>
          <p className="mt-1 text-sm text-[#718075]">
            Track and manage your resort's incoming payments.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setSuccess("");
            setModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#174D35]"
        >
          <Plus size={18} />
          Add New Income
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")} aria-label="Close error">
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#718075]">Income in Current Page</p>
              <h2 className="mt-2 text-2xl font-bold text-[#174D35]">
                {money(pageIncome)}
              </h2>
            </div>
            <div className="rounded-xl bg-[#EAF3E9] p-3 text-[#236B45]">
              <TrendingUp size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#89968B]">
            Sum of the currently displayed records
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#718075]">Matching Transactions</p>
              <h2 className="mt-2 text-2xl font-bold text-[#174D35]">
                {total}
              </h2>
            </div>
            <div className="rounded-xl bg-[#F8F0DE] p-3 text-[#B38335]">
              <ReceiptText size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#89968B]">
            Transactions matching your filters
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E1E9DF] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#89968B]"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search reference, category, account..."
              className="w-full rounded-xl border border-[#E1E9DF] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#6D9B50]"
            />
          </div>

          <input
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
            aria-label="From date"
          />

          <input
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
            aria-label="To date"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E1E9DF] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#174D35]">Income Transactions</h2>
            <p className="mt-1 text-xs text-[#89968B]">
              Latest recorded income entries
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => void loadIncome()}
              className="flex items-center gap-2 rounded-lg border border-[#E1E9DF] px-3 py-2 text-sm text-[#526357] hover:bg-[#F5F7F1]"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
            <button
              onClick={exportCSV}
              disabled={items.length === 0}
              className="flex items-center gap-2 rounded-lg border border-[#E1E9DF] px-3 py-2 text-sm text-[#526357] hover:bg-[#F5F7F1] disabled:opacity-40"
            >
              <ArrowDownToLine size={15} />
              Export CSV
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#F5F7F1] text-xs uppercase text-[#718075]">
              <tr>
                <th className="px-5 py-4">Reference</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Payment Account</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4 text-right">Amount</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E1E9DF]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#89968B]">
                    Loading income transactions...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center">
                    <Wallet
                      size={32}
                      className="mx-auto mb-3 text-[#A8B6A9]"
                    />
                    <p className="font-semibold text-[#526357]">
                      No income records found
                    </p>
                    <p className="mt-1 text-xs text-[#89968B]">
                      Add your first income transaction.
                    </p>
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAFBF8]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#174D35]">
                        {item.reference_no}
                      </p>
                      <p className="mt-1 max-w-[180px] truncate text-xs text-[#89968B]">
                        {item.description || "No description"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#526357]">
                      {item.category_name}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-[#526357]">
                        <Banknote size={16} className="text-[#6D9B50]" />
                        {item.account_name}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#718075]">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} />
                        {dateLabel(item.payment_date)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-[#236B45]">
                      +{money(item.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E1E9DF] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#89968B]">
            Showing {items.length} of {total} records
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-[#E1E9DF] px-3 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-[#526357]">
              {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-[#E1E9DF] px-3 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#10271B]/50 p-4">
          <div className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] p-5">
              <div>
                <h2 className="text-lg font-bold text-[#174D35]">
                  Add New Income
                </h2>
                <p className="mt-1 text-xs text-[#89968B]">
                  Record a payment received by your resort.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-[#718075] hover:bg-[#F5F7F1]"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#526357]">
                  Income Category *
                </label>
                <select
                  required
                  value={form.category_id}
                  onChange={(event) =>
                    setForm({ ...form, category_id: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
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
                <label className="mb-2 block text-sm font-medium text-[#526357]">
                  Payment Account *
                </label>
                <select
                  required
                  value={form.account_id}
                  onChange={(event) =>
                    setForm({ ...form, account_id: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                >
                  <option value="">Select payment account</option>
                  {options.accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#526357]">
                  Amount (BDT) *
                </label>
                <input
                  required
                  min="0.01"
                  step="0.01"
                  type="number"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#526357]">
                  Payment Date *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={form.payment_date}
                  onChange={(event) =>
                    setForm({ ...form, payment_date: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#526357]">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Optional details about this income..."
                  className="w-full resize-none rounded-xl border border-[#E1E9DF] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    resetForm();
                  }}
                  className="rounded-xl border border-[#E1E9DF] px-5 py-3 text-sm font-semibold text-[#526357]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || options.categories.length === 0 || options.accounts.length === 0}
                  className="rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#174D35] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Income"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
