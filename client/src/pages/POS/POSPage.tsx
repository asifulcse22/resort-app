import { useEffect, useState, useMemo } from "react";
import {
  Utensils,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  RefreshCw,
  ShoppingBag,
  X,
} from "lucide-react";
import {
  fetchPosItems,
  fetchPosOrders,
  createPosOrder,
  updateOrderStatus,
  type PosItem,
  type PosOrder,
  type PosOrderItem,
} from "../../services/pos";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

interface CartItem extends PosOrderItem {
  id: string; // pos_item_id
}

export default function POSPage() {
  const [activeView, setActiveView] = useState<"terminal" | "orders">("terminal");

  // Terminal state
  const [items, setItems] = useState<PosItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("Walk-in Guest");
  const [roomNumber, setRoomNumber] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "charged_to_room" | "unpaid">("paid");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Orders History state
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Receipt Modal
  const [receiptOrder, setReceiptOrder] = useState<PosOrder | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadItems() {
    try {
      setLoadingItems(true);
      setError("");
      const res = await fetchPosItems(selectedCategory, search);
      setItems(res.items);
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu items");
    } finally {
      setLoadingItems(false);
    }
  }

  async function loadOrders() {
    try {
      setLoadingOrders(true);
      setError("");
      const res = await fetchPosOrders(1, 30);
      setOrders(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load POS orders");
    } finally {
      setLoadingOrders(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, [selectedCategory, search]);

  useEffect(() => {
    if (activeView === "orders") {
      loadOrders();
    }
  }, [activeView]);

  function addToCart(item: PosItem) {
    setCart((prev) => {
      const existing = prev.find((i) => i.pos_item_id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.pos_item_id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: item.id,
          pos_item_id: item.id,
          item_name: item.name,
          quantity: 1,
          unit_price: Number(item.price),
        },
      ];
    });
  }

  function updateQuantity(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.pos_item_id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  }

  function removeFromCart(id: string) {
    setCart((prev) => prev.filter((i) => i.pos_item_id !== id));
  }

  function clearCart() {
    setCart([]);
    setCustomerName("Walk-in Guest");
    setRoomNumber("");
    setOrderNotes("");
  }

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
    const tax = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + tax;
    return { subtotal, tax, grandTotal };
  }, [cart]);

  async function handleCheckout() {
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    setError("");
    setSuccess("");
    try {
      const order = await createPosOrder({
        customer_name: customerName || "Walk-in Guest",
        room_number: roomNumber || undefined,
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        notes: orderNotes,
        items: cart.map((i) => ({
          pos_item_id: i.pos_item_id,
          item_name: i.item_name,
          quantity: i.quantity,
          unit_price: i.unit_price,
        })),
      });

      setSuccess(`Order ${order.order_number} created successfully!`);
      setReceiptOrder(order);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    try {
      await updateOrderStatus(orderId, newStatus);
      loadOrders();
    } catch (err) {
      setError("Failed to update status");
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
            <Utensils size={22} />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-[#174D35]">Restaurant & POS Terminal</h1>
            <p className="text-sm text-gray-500">Phase 5: Sundarbans dining, beverage billing & room service orders</p>
          </div>
        </div>

        <div className="flex rounded-xl border border-[#E1E9DF] bg-white p-1">
          <button
            onClick={() => setActiveView("terminal")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              activeView === "terminal"
                ? "bg-[#236B45] text-white shadow-xs"
                : "text-gray-600 hover:text-[#174D35]"
            }`}
          >
            POS Terminal
          </button>
          <button
            onClick={() => setActiveView("orders")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              activeView === "orders"
                ? "bg-[#236B45] text-white shadow-xs"
                : "text-gray-600 hover:text-[#174D35]"
            }`}
          >
            Order History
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

      {/* ================= TERMINAL VIEW ================= */}
      {activeView === "terminal" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Menu Catalog Section (7 Cols) */}
          <div className="space-y-4 lg:col-span-7">
            {/* Search and Category Chips */}
            <div className="rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs space-y-3">
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search food, beverages, seafood..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE6DA] bg-[#F5F7F1]/50 py-2 pl-10 pr-4 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden"
                />
              </div>

              {/* Categories */}
              <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedCategory("")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    selectedCategory === ""
                      ? "bg-[#174D35] text-white"
                      : "bg-[#F5F7F1] text-gray-700 hover:bg-[#E9DFC8]/50"
                  }`}
                >
                  All Items
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                      selectedCategory === cat
                        ? "bg-[#174D35] text-white"
                        : "bg-[#F5F7F1] text-gray-700 hover:bg-[#E9DFC8]/50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {loadingItems ? (
                <div className="col-span-2 py-12 text-center text-gray-400">
                  <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                  Loading restaurant menu...
                </div>
              ) : items.length === 0 ? (
                <div className="col-span-2 py-12 text-center text-gray-400">
                  No food or beverage items found.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs transition-all hover:border-[#236B45] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-[#F0F5ED] px-2 py-0.5 text-[11px] font-semibold text-[#174D35]">
                          {item.category}
                        </span>
                        <span className="text-sm font-bold text-[#174D35]">
                          {money(item.price)}
                        </span>
                      </div>
                      <h4 className="mt-2 font-bold text-[#174D35] group-hover:text-[#236B45]">
                        {item.name}
                      </h4>
                      {item.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex items-center justify-end">
                      <span className="flex items-center gap-1 rounded-lg bg-[#236B45] px-2.5 py-1 text-xs font-semibold text-white group-hover:bg-[#174D35]">
                        <Plus size={14} /> Add to Order
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Order Cart Section (5 Cols) */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 flex flex-col rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag size={20} className="text-[#174D35]" />
                  <h3 className="font-bold text-[#174D35]">Active Order</h3>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Order Items List */}
              <div className="mt-3 max-h-72 divide-y divide-[#E1E9DF] overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="py-10 text-center text-gray-400">
                    <Utensils size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-medium">Order is empty</p>
                    <p className="text-xs">Click items on the left to add to bill</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.pos_item_id} className="flex items-center justify-between py-2.5">
                      <div className="flex-1 pr-2">
                        <p className="text-xs font-bold text-[#174D35]">{item.item_name}</p>
                        <p className="text-[11px] text-gray-400">{money(item.unit_price)} each</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQuantity(item.pos_item_id!, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F5F7F1] text-gray-700 hover:bg-[#E9DFC8]"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-[#174D35]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.pos_item_id!, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F5F7F1] text-gray-700 hover:bg-[#E9DFC8]"
                        >
                          <Plus size={12} />
                        </button>
                        <span className="w-16 text-right text-xs font-bold text-[#174D35]">
                          {money(item.quantity * item.unit_price)}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.pos_item_id!)}
                          className="text-gray-400 hover:text-red-500 pl-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Order Info Fields */}
              <div className="mt-4 space-y-3 border-t border-[#E1E9DF] pt-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-gray-600">Guest / Table Name</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Table 4 or Guest Name"
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 focus:border-[#236B45] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-gray-600">Room # (for Room Service)</label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="e.g. 102 (optional)"
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 focus:border-[#236B45] focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-gray-600">Billing Settlement</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 focus:border-[#236B45] focus:outline-hidden font-medium"
                    >
                      <option value="paid">Paid Now</option>
                      <option value="charged_to_room">Charge to Room Bill</option>
                      <option value="unpaid">Unpaid / Open</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-gray-600">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 focus:border-[#236B45] focus:outline-hidden font-medium"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Credit / Debit Card</option>
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Bill Totals Summary */}
              <div className="mt-4 space-y-1.5 border-t border-[#E1E9DF] pt-3 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-semibold">{money(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>VAT & Service (5%)</span>
                  <span className="font-semibold">{money(totals.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-[#E1E9DF] pt-2 text-sm font-bold text-[#174D35]">
                  <span>Total Amount</span>
                  <span className="text-base text-[#236B45]">{money(totals.grandTotal)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                disabled={cart.length === 0 || submittingOrder}
                onClick={handleCheckout}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#236B45] py-3 text-sm font-bold text-white shadow-md hover:bg-[#174D35] disabled:opacity-50"
              >
                <Receipt size={18} />
                {submittingOrder ? "Processing..." : `Place Order & Print ( ${money(totals.grandTotal)} )`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ORDER HISTORY VIEW ================= */}
      {activeView === "orders" && (
        <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-xs">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[#E1E9DF] bg-[#F5F7F1] text-xs font-semibold uppercase text-[#174D35]">
                <tr>
                  <th className="px-5 py-3.5">Order #</th>
                  <th className="px-5 py-3.5">Guest / Table</th>
                  <th className="px-5 py-3.5">Room</th>
                  <th className="px-5 py-3.5">Items Ordered</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5 text-center">Settlement</th>
                  <th className="px-5 py-3.5 text-center">Kitchen Status</th>
                  <th className="px-5 py-3.5 text-center">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E9DF]">
                {loadingOrders ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                      Loading orders history...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F5F7F1]/60">
                      <td className="px-5 py-3.5 font-bold text-[#174D35]">
                        {o.order_number}
                        <p className="text-[11px] font-normal text-gray-400">
                          {new Date(o.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-gray-800">
                        {o.customer_name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-600">
                        {o.room_number ? `Room ${o.room_number}` : "Dine-in"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-600">
                        {o.items?.map((i) => `${i.quantity}x ${i.item_name}`).join(", ") || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#174D35]">
                        {money(o.total_amount)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            o.payment_status === "paid"
                              ? "bg-green-100 text-green-700"
                              : o.payment_status === "charged_to_room"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {o.payment_status === "charged_to_room" ? "Room Bill" : o.payment_status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <select
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                          className={`rounded-lg px-2 py-1 text-xs font-bold border border-transparent ${
                            o.status === "completed"
                              ? "bg-emerald-50 text-emerald-800"
                              : o.status === "preparing"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="preparing">Preparing</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          onClick={() => setReceiptOrder(o)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-[#E9DFC8]/50 hover:text-[#174D35]"
                        >
                          <Receipt size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs">
          <div className="my-auto max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Order Receipt</span>
              <button onClick={() => setReceiptOrder(null)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 text-center">
              <h2 className="text-lg font-black tracking-tight text-[#174D35]">RESORT 360</h2>
              <p className="text-xs text-gray-500">Sundarbans Eco Sanctuary & Restaurant</p>
              <p className="mt-1 text-[11px] text-gray-400">Receipt #{receiptOrder.order_number}</p>
            </div>

            <div className="mt-4 border-t border-dashed border-gray-300 pt-3 text-xs space-y-1">
              <div className="flex justify-between text-gray-600">
                <span>Guest:</span>
                <span className="font-semibold text-gray-800">{receiptOrder.customer_name}</span>
              </div>
              {receiptOrder.room_number && (
                <div className="flex justify-between text-gray-600">
                  <span>Room:</span>
                  <span className="font-semibold text-gray-800">Room {receiptOrder.room_number}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Date:</span>
                <span>{new Date(receiptOrder.created_at || Date.now()).toLocaleString("en-GB")}</span>
              </div>
            </div>

            <div className="mt-3 border-t border-dashed border-gray-300 pt-3">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-400 border-b pb-1">
                    <th className="text-left font-normal">Item</th>
                    <th className="text-center font-normal">Qty</th>
                    <th className="text-right font-normal">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {receiptOrder.items?.map((item, idx) => (
                    <tr key={idx} className="py-1">
                      <td className="py-1 text-gray-800 font-medium">{item.item_name}</td>
                      <td className="py-1 text-center text-gray-600">{item.quantity}</td>
                      <td className="py-1 text-right font-semibold text-gray-800">{money(item.quantity * item.unit_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 border-t border-dashed border-gray-300 pt-2 text-xs space-y-1">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{money(receiptOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>VAT (5%)</span>
                <span>{money(receiptOrder.tax_amount)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-[#174D35] pt-1 border-t">
                <span>TOTAL</span>
                <span className="text-[#236B45]">{money(receiptOrder.total_amount)}</span>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 rounded-xl bg-[#236B45] py-2 text-xs font-bold text-white hover:bg-[#174D35]"
              >
                Print Receipt
              </button>
              <button
                onClick={() => setReceiptOrder(null)}
                className="rounded-xl border border-[#E1E9DF] px-4 py-2 text-xs font-medium text-gray-600 hover:bg-[#F5F7F1]"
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
