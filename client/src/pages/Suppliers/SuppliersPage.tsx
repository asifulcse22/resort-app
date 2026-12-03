import { useEffect, useState, useMemo } from "react";
import {
  Truck,
  Search,
  Plus,
  RefreshCw,
  Phone,
  MapPin,
  X,
  Edit2,
  Trash2,
  Building2,
} from "lucide-react";
import {
  fetchSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  type Supplier,
  type SupplierInput,
} from "../../services/suppliers";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const emptySupplierForm: SupplierInput = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  category: "General Supplies",
  balance: 0,
  status: "active",
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierInput>(emptySupplierForm);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const data = await fetchSuppliers(search);
      setSuppliers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [search]);

  const stats = useMemo(() => {
    const total = suppliers.length;
    const active = suppliers.filter((s) => s.status === "active").length;
    const totalBalance = suppliers.reduce((sum, s) => sum + Number(s.balance || 0), 0);
    return { total, active, totalBalance };
  }, [suppliers]);

  function openCreate() {
    setEditingSupplier(null);
    setForm(emptySupplierForm);
    setModalOpen(true);
  }

  function openEdit(s: Supplier) {
    setEditingSupplier(s);
    setForm({
      name: s.name,
      contact_person: s.contact_person || "",
      phone: s.phone,
      email: s.email || "",
      address: s.address || "",
      category: s.category,
      balance: Number(s.balance || 0),
      status: s.status,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, form);
        setSuccess("Supplier updated successfully!");
      } else {
        await createSupplier(form);
        setSuccess("New supplier registered!");
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s: Supplier) {
    if (!confirm(`Delete supplier "${s.name}"?`)) return;
    try {
      await deleteSupplier(s.id);
      setSuccess("Supplier deleted successfully");
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete supplier");
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <Truck size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[#174D35]">Suppliers & Vendors</h1>
              <p className="text-sm text-gray-500">Phase 5: Linen providers, seafood merchants & grocery supply partners</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadData()}
            className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#174D35]"
          >
            <Plus size={16} /> Register Supplier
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
          <span className="text-sm font-medium text-gray-500">Total Suppliers</span>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{stats.total}</p>
          <p className="mt-1 text-xs text-gray-400">Registered supply partners</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <span className="text-sm font-medium text-gray-500">Active Supply Channels</span>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.active}</p>
          <p className="mt-1 text-xs text-gray-400">Regularly restocked</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <span className="text-sm font-medium text-gray-500">Outstanding Payables</span>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(stats.totalBalance)}</p>
          <p className="mt-1 text-xs text-gray-400">Due vendor balances</p>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search suppliers by name, contact person or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#DCE6DA] bg-[#F5F7F1]/50 py-2 pl-10 pr-4 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden"
          />
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
              <tr>
                <th className="px-5 py-3.5">Company / Supplier</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Contact Person & Phone</th>
                <th className="px-5 py-3.5">Address</th>
                <th className="px-5 py-3.5 text-right">Balance Due</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E9DF]">
              {loading && suppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                    Loading suppliers...
                  </td>
                </tr>
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No suppliers found matching your query.
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5F7F1]/60">
                    <td className="px-5 py-3.5 font-bold text-[#174D35]">
                      <div className="flex flex-wrap items-center gap-2">
                        <Building2 size={16} className="text-gray-400" />
                        <div>
                          <p className="font-semibold text-[#174D35]">{s.name}</p>
                          <p className="text-xs text-gray-400">ID: #{s.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-lg bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                        {s.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-700">
                      <p className="font-semibold">{s.contact_person || "—"}</p>
                      <span className="flex items-center gap-1 text-gray-500">
                        <Phone size={12} /> {s.phone}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-600">
                      <span className="line-clamp-1 flex items-center gap-1">
                        <MapPin size={12} className="text-gray-400" /> {s.address || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#174D35]">
                      {money(s.balance)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          s.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(s)}
                          title="Edit Supplier"
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          title="Delete Supplier"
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

      {/* Add / Edit Supplier Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">
                {editingSupplier ? "Edit Supplier" : "Register Supplier"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Company / Supplier Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sundarbans Fresh Seafood"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Rafiqul Islam"
                    value={form.contact_person}
                    onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+8801711223344"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Supply Category</label>
                <input
                  type="text"
                  placeholder="e.g. Fresh Fish & Seafood, Linens, Groceries"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Address / Location</label>
                <input
                  type="text"
                  placeholder="e.g. Mongla Port Road, Bagerhat"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Payable Balance (৳)</label>
                  <input
                    type="number"
                    value={form.balance}
                    onChange={(e) => setForm({ ...form, balance: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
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
                  {saving ? "Saving..." : editingSupplier ? "Update Supplier" : "Register Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
