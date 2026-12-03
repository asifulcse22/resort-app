import { useEffect, useState, useMemo } from "react";
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Wallet,
  X,
  Eye,
  Edit2,
  Trash2,
  BedDouble,
} from "lucide-react";
import {
  fetchCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  fetchCustomerById,
  type Customer,
  type CustomerDetail,
  type CustomerInput,
} from "../../services/customers";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const formatDate = (val?: string | null) => {
  if (!val) return "No stays yet";
  return new Date(val).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const emptyForm: CustomerInput = {
  name: "",
  phone: "",
  email: "",
  address: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Detail Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<CustomerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  async function loadCustomers() {
    try {
      setLoading(true);
      setError("");
      const res = await fetchCustomers(search, page);
      setCustomers(res.data);
      setTotalPages(res.pagination.totalPages || 1);
      setTotalCount(res.pagination.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, [search, page]);

  const stats = useMemo(() => {
    const totalSpent = customers.reduce((acc, c) => acc + Number(c.total_spent || 0), 0);
    const totalBookings = customers.reduce((acc, c) => acc + Number(c.total_bookings || 0), 0);
    return {
      totalGuests: totalCount || customers.length,
      totalSpent,
      totalBookings,
    };
  }, [customers, totalCount]);

  function openCreateModal() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(c: Customer) {
    setEditingCustomer(c);
    setForm({
      name: c.name,
      phone: c.phone,
      email: c.email || "",
      address: c.address || "",
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, form);
        setSuccess("Customer profile updated successfully!");
      } else {
        await createCustomer(form);
        setSuccess("New customer registered successfully!");
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Customer) {
    if (!confirm(`Are you sure you want to delete customer "${c.name}"?`)) return;
    try {
      await deleteCustomer(c.id);
      setSuccess("Customer removed successfully");
      loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot delete customer");
    }
  }

  async function viewCustomerDetails(c: Customer) {
    try {
      setLoadingDetail(true);
      setDetailModalOpen(true);
      const detail = await fetchCustomerById(c.id);
      setSelectedDetail(detail);
    } catch (err) {
      setError("Failed to fetch customer history");
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <Users size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[#174D35]">Guests & Customers</h1>
              <p className="text-sm text-gray-500">Phase 3: Customer profile, history & stays</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadCustomers()}
            className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3.5 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#174D35]"
          >
            <Plus size={18} />
            Add Customer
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Total Registered Guests</span>
            <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
              <Users size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{stats.totalGuests}</p>
          <p className="mt-1 text-xs text-gray-500">Resort database</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Total Bookings Completed</span>
            <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
              <BedDouble size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{stats.totalBookings}</p>
          <p className="mt-1 text-xs text-gray-500">Historical stays</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Total Guest Spending</span>
            <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
              <Wallet size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(stats.totalSpent)}</p>
          <p className="mt-1 text-xs text-gray-500">Cumulative revenue</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer name, phone number, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#DCE6DA] bg-[#F5F7F1]/50 py-2 pl-10 pr-4 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden"
          />
        </div>
      </div>

      {/* Customer Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
              <tr>
                <th className="px-5 py-3.5">Guest Name</th>
                <th className="px-5 py-3.5">Phone & Email</th>
                <th className="px-5 py-3.5">Address</th>
                <th className="px-5 py-3.5 text-center">Stays</th>
                <th className="px-5 py-3.5 text-right">Total Spent</th>
                <th className="px-5 py-3.5">Last Stay</th>
                <th className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E9DF]">
              {loading && customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400">
                    <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                    Loading guest records...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-500">
                    No customers found matching your search.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F5F7F1]/60">
                    <td className="px-5 py-3.5 font-medium text-[#174D35]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E9DFC8] font-bold text-[#174D35]">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-[#174D35]">{c.name}</p>
                          <p className="text-xs text-gray-400">ID: #{c.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col text-xs text-gray-600">
                        <span className="flex items-center gap-1">
                          <Phone size={12} className="text-gray-400" /> {c.phone}
                        </span>
                        {c.email && (
                          <span className="flex items-center gap-1 text-gray-400">
                            <Mail size={12} /> {c.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      <span className="line-clamp-1 flex items-center gap-1 text-xs">
                        <MapPin size={12} className="text-gray-400" /> {c.address || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="rounded-full bg-[#F0F5ED] px-2.5 py-0.5 text-xs font-semibold text-[#174D35]">
                        {c.total_bookings} stay{Number(c.total_bookings) === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#174D35]">
                      {money(c.total_spent)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} className="text-gray-400" />
                        {formatDate(c.last_booking_date)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => viewCustomerDetails(c)}
                          title="View Stay History"
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => openEditModal(c)}
                          title="Edit Customer"
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          title="Delete Customer"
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E1E9DF] px-5 py-3 text-xs text-gray-500">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E1E9DF] px-3 py-1 font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#E1E9DF] px-3 py-1 font-medium disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">
                {editingCustomer ? "Edit Customer Profile" : "Register New Guest"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mahfuzur Rahman"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +8801711223344"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Email Address</label>
                <input
                  type="email"
                  placeholder="guest@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">City / Address</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Gulshan, Dhaka"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                >
                  {saving ? "Saving..." : editingCustomer ? "Update Profile" : "Register Guest"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Guest Details & Stay History Modal */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#174D35]">Guest Profile & History</h3>
                <p className="text-xs text-gray-500">Resort stay records & billing</p>
              </div>
              <button onClick={() => setDetailModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            {loadingDetail || !selectedDetail ? (
              <div className="py-12 text-center text-gray-400">
                <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                Loading stay history...
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F5F7F1] p-4 text-sm sm:grid-cols-4">
                  <div>
                    <span className="text-xs text-gray-500">Name</span>
                    <p className="font-semibold text-[#174D35]">{selectedDetail.name}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Phone</span>
                    <p className="font-semibold text-[#174D35]">{selectedDetail.phone}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Total Stays</span>
                    <p className="font-semibold text-[#174D35]">{selectedDetail.total_bookings}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Lifetime Spent</span>
                    <p className="font-semibold text-[#174D35]">{money(selectedDetail.total_spent)}</p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Booking History</h4>
                  <div className="max-h-60 overflow-auto rounded-xl border border-[#E1E9DF]">
                    <table className="w-full min-w-[520px] text-left text-xs">
                      <thead className="bg-[#F5F7F1] text-gray-600">
                        <tr>
                          <th className="p-2.5">Booking #</th>
                          <th className="p-2.5">Room</th>
                          <th className="p-2.5">Dates</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E9DF]">
                        {selectedDetail.bookings && selectedDetail.bookings.length > 0 ? (
                          selectedDetail.bookings.map((b) => (
                            <tr key={b.id}>
                              <td className="p-2.5 font-semibold text-[#174D35]">{b.booking_number}</td>
                              <td className="p-2.5">Room {b.room_number} ({b.room_type})</td>
                              <td className="p-2.5 text-gray-500">{formatDate(b.check_in)} - {formatDate(b.check_out)}</td>
                              <td className="p-2.5 capitalize">{b.status}</td>
                              <td className="p-2.5 text-right font-semibold text-[#174D35]">{money(b.total_amount)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-gray-400">
                              No prior room bookings found for this customer.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setDetailModalOpen(false)}
                    className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
