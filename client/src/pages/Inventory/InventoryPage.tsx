import { useEffect, useState } from "react";
import {
  Boxes,
  Search,
  Plus,
  RefreshCw,
  AlertTriangle,
  ArrowUpDown,
  History,
  X,
  Edit2,
  Trash2,
  Layers,
  DollarSign,
} from "lucide-react";
import {
  fetchInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  adjustInventoryStock,
  fetchStockLogs,
  type InventoryItem,
  type InventoryStats,
  type InventoryItemInput,
  type StockAdjustmentInput,
} from "../../services/inventory";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const emptyItemForm: InventoryItemInput = {
  name: "",
  category: "Housekeeping",
  item_code: "",
  quantity: 0,
  unit: "pcs",
  min_stock_alert: 5,
  cost_price: 0,
};

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stats, setStats] = useState<InventoryStats>({
    total_items: 0,
    low_stock_items: 0,
    total_valuation: 0,
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Modals
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<InventoryItemInput>(emptyItemForm);
  const [savingItem, setSavingItem] = useState(false);

  // Adjust stock modal
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedAdjustItem, setSelectedAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustData, setAdjustData] = useState<StockAdjustmentInput>({
    change_type: "in",
    quantity: 1,
    notes: "",
  });
  const [adjusting, setAdjusting] = useState(false);

  // Logs modal
  const [logsModalOpen, setLogsModalOpen] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const res = await fetchInventory(search, selectedCategory, lowStockOnly);
      setItems(res.items);
      setStats(res.stats);
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [search, selectedCategory, lowStockOnly]);

  function openAddItem() {
    setEditingItem(null);
    setForm(emptyItemForm);
    setItemModalOpen(true);
  }

  function openEditItem(item: InventoryItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      item_code: item.item_code,
      quantity: Number(item.quantity),
      unit: item.unit,
      min_stock_alert: Number(item.min_stock_alert),
      cost_price: Number(item.cost_price),
      supplier_id: item.supplier_id,
    });
    setItemModalOpen(true);
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setSavingItem(true);
    setError("");
    setSuccess("");
    try {
      if (editingItem) {
        await updateInventoryItem(editingItem.id, form);
        setSuccess("Inventory item updated successfully!");
      } else {
        await createInventoryItem(form);
        setSuccess("New inventory item created!");
      }
      setItemModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setSavingItem(false);
    }
  }

  async function handleDeleteItem(item: InventoryItem) {
    if (!confirm(`Delete inventory item "${item.name}"?`)) return;
    try {
      await deleteInventoryItem(item.id);
      setSuccess("Item deleted successfully");
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete item");
    }
  }

  function openAdjustStock(item: InventoryItem) {
    setSelectedAdjustItem(item);
    setAdjustData({
      change_type: "in",
      quantity: 1,
      notes: "Stock replenishment",
    });
    setAdjustModalOpen(true);
  }

  async function handleStockAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAdjustItem) return;
    setAdjusting(true);
    setError("");
    setSuccess("");
    try {
      const res = await adjustInventoryStock(selectedAdjustItem.id, adjustData);
      setSuccess(res.message);
      setAdjustModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adjustment failed");
    } finally {
      setAdjusting(false);
    }
  }

  async function viewLogs() {
    try {
      setLoadingLogs(true);
      setLogsModalOpen(true);
      const data = await fetchStockLogs(30);
      setLogs(data);
    } catch (err) {
      setError("Failed to load logs");
    } finally {
      setLoadingLogs(false);
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <Boxes size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[#174D35]">Inventory & Stock Management</h1>
              <p className="text-sm text-gray-500">Phase 4: Linen, toiletries, restaurant supplies & stock tracking</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={viewLogs}
            className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
          >
            <History size={16} /> Stock History
          </button>
          <button
            onClick={() => loadData()}
            className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={openAddItem}
            className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#174D35]"
          >
            <Plus size={16} /> Add Inventory Item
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
            <span className="text-sm font-medium text-gray-500">Total Catalog Items</span>
            <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
              <Layers size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{stats.total_items}</p>
          <p className="mt-1 text-xs text-gray-400">Tracked SKUs</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Low Stock Alerts</span>
            <span className="rounded-lg bg-amber-100 p-2 text-amber-700">
              <AlertTriangle size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">{stats.low_stock_items}</p>
          <p className="mt-1 text-xs text-gray-400">Needs replenishment</p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Total Stock Valuation</span>
            <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
              <DollarSign size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(stats.total_valuation)}</p>
          <p className="mt-1 text-xs text-gray-400">At cost price</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search items by name or item code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#DCE6DA] bg-[#F5F7F1]/50 py-2 pl-10 pr-4 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-[#DCE6DA] bg-white px-3 py-2 text-xs font-medium text-gray-700"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
              lowStockOnly
                ? "bg-amber-600 text-white"
                : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
            }`}
          >
            Low Stock Only
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
              <tr>
                <th className="px-5 py-3.5">Item Name & Code</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5 text-center">Available Stock</th>
                <th className="px-5 py-3.5 text-center">Min Alert</th>
                <th className="px-5 py-3.5 text-right">Cost Price</th>
                <th className="px-5 py-3.5 text-right">Total Value</th>
                <th className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E9DF]">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                    Loading inventory records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No items match the selected filter.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const isLow = Number(item.quantity) <= Number(item.min_stock_alert);
                  const totalVal = Number(item.quantity) * Number(item.cost_price);
                  return (
                    <tr key={item.id} className="hover:bg-[#F5F7F1]/60">
                      <td className="px-5 py-3.5 font-medium text-[#174D35]">
                        <p className="font-semibold text-[#174D35]">{item.name}</p>
                        <p className="text-xs text-gray-400">{item.item_code}</p>
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">
                        <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isLow
                              ? "bg-red-100 text-red-700 animate-pulse"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center text-xs text-gray-500">
                        {item.min_stock_alert} {item.unit}
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium text-gray-700">
                        {money(item.cost_price)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#174D35]">
                        {money(totalVal)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openAdjustStock(item)}
                            title="Adjust / In-Out Stock"
                            className="rounded-lg bg-[#236B45]/10 px-2.5 py-1 text-xs font-semibold text-[#236B45] hover:bg-[#236B45] hover:text-white"
                          >
                            <ArrowUpDown size={14} className="inline mr-1" /> Adjust
                          </button>
                          <button
                            onClick={() => openEditItem(item)}
                            title="Edit Item"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item)}
                            title="Delete Item"
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Item Modal */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">
                {editingItem ? "Edit Inventory Item" : "Create New Inventory Item"}
              </h3>
              <button onClick={() => setItemModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. King Bed Sheet Set"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Category *</label>
                  <input
                    type="text"
                    required
                    placeholder="Housekeeping, F&B..."
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Unit *</label>
                  <input
                    type="text"
                    required
                    placeholder="pcs, kg, box..."
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Min Alert</label>
                  <input
                    type="number"
                    min={0}
                    value={form.min_stock_alert}
                    onChange={(e) => setForm({ ...form, min_stock_alert: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174D35]">Unit Cost (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.cost_price}
                    onChange={(e) => setForm({ ...form, cost_price: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Item Code (optional)</label>
                <input
                  type="text"
                  placeholder="Auto-generated if blank (e.g. INV-LIN-001)"
                  value={form.item_code}
                  onChange={(e) => setForm({ ...form, item_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                >
                  {savingItem ? "Saving..." : editingItem ? "Update Item" : "Save Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustModalOpen && selectedAdjustItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">Stock Adjustment</h3>
              <button onClick={() => setAdjustModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleStockAdjust} className="mt-4 space-y-4">
              <div className="rounded-xl bg-[#F5F7F1] p-3 text-xs">
                <p className="font-semibold text-[#174D35]">{selectedAdjustItem.name}</p>
                <p className="text-gray-500">Current available stock: <strong>{selectedAdjustItem.quantity} {selectedAdjustItem.unit}</strong></p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Action / Change Type</label>
                <select
                  value={adjustData.change_type}
                  onChange={(e) => setAdjustData({ ...adjustData, change_type: e.target.value as any })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm font-semibold text-[#174D35] focus:border-[#236B45] focus:outline-hidden"
                >
                  <option value="in">➕ Stock In / Restock (+)</option>
                  <option value="out">➖ Stock Out / Used (-)</option>
                  <option value="waste">⚠️ Waste / Damaged (-)</option>
                  <option value="adjustment">🔄 Direct Physical Count Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">
                  {adjustData.change_type === "adjustment" ? "Exact Count (" + selectedAdjustItem.unit + ")" : "Quantity (" + selectedAdjustItem.unit + ")"}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={adjustData.quantity}
                  onChange={(e) => setAdjustData({ ...adjustData, quantity: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm font-bold text-[#174D35] focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174D35]">Notes / Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Received shipment from Mongla supplier"
                  value={adjustData.notes}
                  onChange={(e) => setAdjustData({ ...adjustData, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-sm focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-sm font-medium text-gray-600 hover:bg-[#F5F7F1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="rounded-xl bg-[#236B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
                >
                  {adjusting ? "Updating..." : "Confirm Stock Change"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Logs Modal */}
      {logsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
              <h3 className="text-lg font-bold text-[#174D35]">Stock Movement Audit Logs</h3>
              <button onClick={() => setLogsModalOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-[#E1E9DF]">
              {loadingLogs ? (
                <div className="py-8 text-center text-gray-400">Loading audit trail...</div>
              ) : logs.length === 0 ? (
                <div className="py-8 text-center text-gray-400">No stock movements recorded yet.</div>
              ) : (
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-[#F5F7F1] text-gray-600">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Item</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5 text-right">Quantity</th>
                      <th className="p-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E9DF]">
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-2.5 text-gray-500">{new Date(log.created_at).toLocaleString("en-GB")}</td>
                        <td className="p-2.5 font-semibold text-[#174D35]">{log.item_name}</td>
                        <td className="p-2.5 capitalize">{log.change_type}</td>
                        <td className="p-2.5 text-right font-bold text-[#174D35]">{log.quantity} {log.unit}</td>
                        <td className="p-2.5 text-gray-600">{log.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setLogsModalOpen(false)}
                className="rounded-xl bg-[#236B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174D35]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
