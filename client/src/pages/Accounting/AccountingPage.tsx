
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  RefreshCw,
  Search,
  Download,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Building2,
  Banknote,
  ArrowRight,
  Landmark
} from "lucide-react";

import {
  createAccountTransfer,
  fetchAccountingOptions,
  fetchAccountingSummary,
  fetchAccountingTransactions,
  type Account,
  type AccountOption,
  type AccountingTransaction
} from "../../services/accounting";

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

const accountIcon = (type: string) => {
  if (type === "cash") return Banknote;
  if (type === "bank") return Landmark;
  if (type === "mobile_banking") return Wallet;
  return Building2;
};

export default function AccountingPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>([]);
  const [transactions, setTransactions] = useState<AccountingTransaction[]>([]);

  const [totalBalance, setTotalBalance] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);
  const [totalDebit, setTotalDebit] = useState(0);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [accountId, setAccountId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [showTransfer, setShowTransfer] = useState(false);
  const [form, setForm] = useState({
    account_id: "",
    destination_account_id: "",
    amount: "",
    description: "",
    payment_date: today
  });

  const loadSummary = useCallback(async () => {
    const result = await fetchAccountingSummary();
    setAccounts(result.data.accounts);
    setTotalBalance(result.data.totals.totalBalance);
    setTotalCredit(result.data.totals.totalCredit);
    setTotalDebit(result.data.totals.totalDebit);
  }, []);

  const loadOptions = useCallback(async () => {
    const result = await fetchAccountingOptions();
    setAccountOptions(result);
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await fetchAccountingTransactions({
        page,
        limit,
        type,
        search: search.trim(),
        from,
        to,
        account_id: accountId ? Number(accountId) : undefined
      });

      setTransactions(result.data);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load transactions"
      );
    } finally {
      setLoading(false);
    }
  }, [page, type, search, from, to, accountId]);

  const refreshAll = useCallback(async () => {
    setError("");
    try {
      await Promise.all([loadSummary(), loadOptions()]);
      await loadTransactions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh accounting"
      );
    }
  }, [loadSummary, loadOptions, loadTransactions]);

  useEffect(() => {
    Promise.all([loadSummary(), loadOptions()]).catch((err) => {
      setError(
        err instanceof Error ? err.message : "Failed to load accounting data"
      );
    });
  }, [loadSummary, loadOptions]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTransactions();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [loadTransactions]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const pageCredit = useMemo(
    () =>
      transactions
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0),
    [transactions]
  );

  const pageDebit = useMemo(
    () =>
      transactions
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0),
    [transactions]
  );

  const resetTransferForm = () => {
    setForm({
      account_id: "",
      destination_account_id: "",
      amount: "",
      description: "",
      payment_date: today
    });
  };

  const handleTransfer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.account_id ||
      !form.destination_account_id ||
      !form.amount
    ) {
      setError("Please complete all required transfer fields.");
      return;
    }

    if (form.account_id === form.destination_account_id) {
      setError("Select two different accounts.");
      return;
    }

    if (Number(form.amount) <= 0) {
      setError("Transfer amount must be greater than zero.");
      return;
    }

    setSaving(true);

    try {
      const result = await createAccountTransfer({
        account_id: Number(form.account_id),
        destination_account_id: Number(form.destination_account_id),
        amount: Number(form.amount),
        description: form.description.trim(),
        payment_date: form.payment_date
      });

      setShowTransfer(false);
      resetTransferForm();
      setPage(1);
      setType("");
      setAccountId("");
      setSearch("");
      setFrom("");
      setTo("");
      setSuccess(result.message || "Transfer completed successfully.");

      await Promise.all([loadSummary(), loadOptions()]);
      const refreshed = await fetchAccountingTransactions({
        page: 1,
        limit
      });
      setTransactions(refreshed.data);
      setTotal(refreshed.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Transfer failed"
      );
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    if (!transactions.length) {
      setError("There are no transactions to export.");
      return;
    }

    const headers = [
      "Reference",
      "Date",
      "Type",
      "Category",
      "From Account",
      "To Account",
      "Amount",
      "Description"
    ];

    const rows = transactions.map((item) => [
      item.reference_no,
      item.payment_date,
      item.type,
      item.category_name || "",
      item.account_name,
      item.destination_account_name || "",
      item.amount,
      item.description || ""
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
    link.download = `resort360-accounting-${today}.csv`;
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
            Accounting & Transactions
          </h1>

          <p className="mt-1 text-sm text-[#748477]">
            Monitor account balances, money movement and financial transactions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshAll}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#E1E9DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#174D35] hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-xl border border-[#E1E9DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#174D35] hover:bg-[#F5F7F1]"
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            onClick={() => {
              setError("");
              setSuccess("");
              setShowTransfer(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#236B45]"
          >
            <ArrowLeftRight size={17} />
            Transfer Money
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError("")} className="ml-auto">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {success}
          <button onClick={() => setSuccess("")} className="ml-auto">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Overall Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#748477]">
                Total Account Balance
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#174D35]">
                {money(totalBalance)}
              </h2>
              <p className="mt-1 text-xs text-[#8A988C]">
                Combined active account balances
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF3E8] p-3 text-[#236B45]">
              <Wallet size={25} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#748477]">
                Total Recorded Income
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#236B45]">
                {money(totalCredit)}
              </h2>
              <p className="mt-1 text-xs text-[#8A988C]">
                Income transactions across accounts
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF3E8] p-3 text-[#236B45]">
              <ArrowDownLeft size={25} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#748477]">
                Total Recorded Expense
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#B96C43]">
                {money(totalDebit)}
              </h2>
              <p className="mt-1 text-xs text-[#8A988C]">
                Expense transactions across accounts
              </p>
            </div>
            <div className="rounded-xl bg-[#FCEEE8] p-3 text-[#B96C43]">
              <ArrowUpRight size={25} />
            </div>
          </div>
        </div>
      </div>

      {/* Individual Account Cards */}
      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-[#174D35]">Account Balances</h2>
          <span className="text-xs text-[#8A988C]">
            {accounts.length} Active Accounts
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {accounts.map((account) => {
            const Icon = accountIcon(account.account_type);

            return (
              <div
                key={account.id}
                className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-[#F5F7F1] p-3 text-[#367C78]">
                    <Icon size={22} />
                  </div>
                  <span className="rounded-lg bg-[#EAF3E8] px-2.5 py-1 text-xs font-semibold text-[#236B45]">
                    Active
                  </span>
                </div>

                <p className="mt-4 text-sm font-semibold text-[#526454]">
                  {account.name}
                </p>

                <h3 className="mt-1 text-xl font-bold text-[#174D35]">
                  {money(account.current_balance)}
                </h3>

                <div className="mt-3 flex justify-between border-t border-[#EDF1E9] pt-3 text-xs">
                  <span className="text-[#8A988C]">Credit</span>
                  <span className="font-semibold text-[#236B45]">
                    {money(account.total_credit)}
                  </span>
                </div>

                <div className="mt-2 flex justify-between text-xs">
                  <span className="text-[#8A988C]">Debit</span>
                  <span className="font-semibold text-[#B96C43]">
                    {money(account.total_debit)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {accounts.length === 0 && !loading && (
          <div className="rounded-xl border border-[#E1E9DF] bg-white p-6 text-center text-sm text-[#8A988C]">
            No active accounts found.
          </div>
        )}
      </div>

      {/* Transaction Ledger */}
      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-sm">
        <div className="border-b border-[#E1E9DF] px-5 py-4">
          <h2 className="font-bold text-[#174D35]">Transaction Ledger</h2>
          <p className="mt-1 text-xs text-[#8A988C]">
            All recorded income, expenses and account transfers
          </p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#EDF1E9] p-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A988C]"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search reference, category, account..."
              className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#6D9B50]"
            />
          </div>

          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm text-[#526454] outline-none focus:border-[#6D9B50]"
          >
            <option value="">All Transactions</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>

          <select
            value={accountId}
            onChange={(event) => {
              setAccountId(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm text-[#526454] outline-none focus:border-[#6D9B50]"
          >
            <option value="">All Accounts</option>
            {accountOptions.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2 md:col-span-2 xl:col-span-5 xl:grid-cols-4">
            <div className="relative">
              <CalendarDays
                size={15}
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
                className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-9 pr-2 text-xs text-[#526454] outline-none focus:border-[#6D9B50]"
              />
            </div>

            <div className="relative">
              <CalendarDays
                size={15}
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
                className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] py-3 pl-9 pr-2 text-xs text-[#526454] outline-none focus:border-[#6D9B50]"
              />
            </div>

            <button
              onClick={() => {
                setSearch("");
                setType("");
                setAccountId("");
                setFrom("");
                setTo("");
                setPage(1);
              }}
              className="rounded-xl border border-[#E1E9DF] bg-white px-3 py-3 text-xs font-semibold text-[#526454] hover:bg-[#F5F7F1]"
            >
              Clear Filters
            </button>

            <div className="flex items-center justify-end text-xs text-[#8A988C]">
              {total} matching records
            </div>
          </div>
        </div>

        {/* Page Summary */}
        <div className="flex flex-wrap gap-5 border-b border-[#EDF1E9] bg-[#FAFBF8] px-5 py-3 text-xs">
          <span className="text-[#748477]">
            Current page income:
            <strong className="ml-1 text-[#236B45]">{money(pageCredit)}</strong>
          </span>
          <span className="text-[#748477]">
            Current page expense:
            <strong className="ml-1 text-[#B96C43]">{money(pageDebit)}</strong>
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#748477]">
            <Loader2 size={22} className="animate-spin text-[#236B45]" />
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 rounded-2xl bg-[#F5F7F1] p-4 text-[#6D9B50]">
              <Wallet size={32} />
            </div>
            <h3 className="font-bold text-[#174D35]">
              No transactions found
            </h3>
            <p className="mt-1 text-sm text-[#8A988C]">
              Try changing your filters or record an income or expense first.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[#F5F7F1] text-xs uppercase tracking-wide text-[#748477]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Type</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Account / Movement</th>
                    <th className="px-5 py-4 text-right font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Created By</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EDF1E9]">
                  {transactions.map((item) => (
                    <tr key={item.id} className="transition hover:bg-[#FAFBF8]">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#236B45]">
                        {item.reference_no}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#526454]">
                        {formatDate(item.payment_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                            item.type === "income"
                              ? "bg-[#EAF3E8] text-[#236B45]"
                              : item.type === "expense"
                              ? "bg-[#FCEEE8] text-[#A65D38]"
                              : "bg-[#E9F1F1] text-[#367C78]"
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-[#526454]">
                        {item.category_name || "—"}
                      </td>

                      <td className="px-5 py-4 text-[#526454]">
                        {item.type === "transfer" ? (
                          <div className="flex items-center gap-2 whitespace-nowrap text-xs">
                            <span>{item.account_name}</span>
                            <ArrowRight size={14} className="text-[#367C78]" />
                            <span>{item.destination_account_name || "—"}</span>
                          </div>
                        ) : (
                          item.account_name
                        )}
                      </td>

                      <td
                        className={`whitespace-nowrap px-5 py-4 text-right font-bold ${
                          item.type === "income"
                            ? "text-[#236B45]"
                            : item.type === "expense"
                            ? "text-[#B96C43]"
                            : "text-[#367C78]"
                        }`}
                      >
                        {item.type === "expense" ? "−" : ""}
                        {money(item.amount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#748477]">
                        {item.created_by_name || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E1E9DF] px-5 py-4 sm:flex-row">
              <p className="text-xs text-[#748477]">
                Page {page} of {totalPages} · {total} total records
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-[#E1E9DF] p-2 text-[#174D35] hover:bg-[#F5F7F1] disabled:opacity-40"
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
                  className="rounded-lg border border-[#E1E9DF] p-2 text-[#174D35] hover:bg-[#F5F7F1] disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Transfer Modal */}
      {showTransfer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#10291D]/50 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowTransfer(false);
            }
          }}
        >
          <div className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#174D35] px-5 py-4 text-white">
              <div>
                <h2 className="text-lg font-bold">Transfer Money</h2>
                <p className="mt-1 text-xs text-white/75">
                  Move funds between resort accounts
                </p>
              </div>

              <button
                onClick={() => setShowTransfer(false)}
                disabled={saving}
                className="rounded-lg p-2 hover:bg-white/10"
                aria-label="Close transfer modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleTransfer} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    From Account *
                  </label>
                  <select
                    required
                    value={form.account_id}
                    onChange={(event) =>
                      setForm({ ...form, account_id: event.target.value })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  >
                    <option value="">Select source</option>
                    {accountOptions.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#526454]">
                    To Account *
                  </label>
                  <select
                    required
                    value={form.destination_account_id}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        destination_account_id: event.target.value
                      })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                  >
                    <option value="">Select destination</option>
                    {accountOptions
                      .filter(
                        (account) => String(account.id) !== form.account_id
                      )
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {form.account_id && form.destination_account_id && (
                <div className="flex items-center justify-center gap-3 rounded-xl bg-[#F5F7F1] p-3 text-sm font-semibold text-[#367C78]">
                  {accountOptions.find(
                    (item) => String(item.id) === form.account_id
                  )?.name}
                  <ArrowRight size={18} />
                  {accountOptions.find(
                    (item) => String(item.id) === form.destination_account_id
                  )?.name}
                </div>
              )}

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
                    Transfer Date *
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
                  placeholder="Write transfer details..."
                  className="w-full resize-none rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] px-3 py-3 text-sm outline-none focus:border-[#6D9B50]"
                />
              </div>

              <div className="rounded-xl border border-[#E1E9DF] bg-[#FAFBF8] p-3 text-xs leading-5 text-[#748477]">
                Account transfers do not count as income or expense. The
                system will check the source account balance before completing
                the transfer.
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#EDF1E9] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowTransfer(false)}
                  className="rounded-xl border border-[#E1E9DF] px-5 py-3 text-sm font-semibold text-[#526454] hover:bg-[#F5F7F1]"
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
                      Processing...
                    </>
                  ) : (
                    <>
                      <ArrowLeftRight size={17} />
                      Confirm Transfer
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
