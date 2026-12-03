
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays, Search, Plus, RefreshCw, X, TreePine,
  Waves, Users, BedDouble, Wallet, Clock, CheckCircle2,
  CreditCard, Leaf
} from "lucide-react";

import heroImage from "../../assets/sundarbans-hero.webp";

import {
  fetchBookings,
  fetchBookingOptions,
  fetchAvailableRooms,
  searchBookingCustomers,
  createBookingCustomer,
  createBooking,
  updateBookingStatus,
  addBookingPayment,
  type Booking,
  type BookingRoom,
  type BookingCustomer,
  type BookingOptions,
} from "../../services/bookings";

const money = (value: number | string) =>
  new Intl.NumberFormat("en-BD").format(Number(value || 0));

// Bangladesh/local browser date (avoids UTC date mismatch)
const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const today = getLocalDate();

const getNextDate = (dateString: string) => {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + 1);
  return getLocalDate(date);
};

const statusStyle: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-green-100 text-green-800",
  checked_in: "bg-blue-100 text-blue-800",
  checked_out: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

const statusLabel: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  checked_in: "Checked In",
  checked_out: "Checked Out",
  cancelled: "Cancelled",
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [options, setOptions] = useState<BookingOptions>({
    rooms: [],
    accounts: [],
    categories: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [modal, setModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(getNextDate(today));

  const [availableRooms, setAvailableRooms] = useState<BookingRoom[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<BookingCustomer[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<BookingCustomer | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [roomId, setRoomId] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [notes, setNotes] = useState("");

  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentAccount, setPaymentAccount] = useState("");
  const [paymentDescription, setPaymentDescription] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [bookingData, optionData] = await Promise.all([
        fetchBookings(),
        fetchBookingOptions(),
      ]);

      setBookings(bookingData);
      setOptions(optionData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load bookings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!customerSearch.trim()) {
        setCustomers([]);
        return;
      }

      try {
        const result = await searchBookingCustomers(customerSearch);
        setCustomers(result);
      } catch {
        setCustomers([]);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [customerSearch]);

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;

    const start = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);

    return Math.max(
      0,
      Math.round((end.getTime() - start.getTime()) / 86400000)
    );
  }, [checkIn, checkOut]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (booking.booking_number || "").toLowerCase().includes(searchText) ||
        (booking.customer_name || "").toLowerCase().includes(searchText) ||
        (booking.customer_phone || "").toLowerCase().includes(searchText) ||
        (booking.room_number || "").toLowerCase().includes(searchText);

      const matchesStatus =
        filter === "all" || booking.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [bookings, search, filter]);

  const summary = useMemo(() => ({
    total: bookings.length,
    confirmed: bookings.filter(b => b.status === "confirmed").length,
    pending: bookings.filter(b => b.status === "pending").length,
    revenue: bookings.reduce(
      (sum, b) => sum + Number(b.paid_amount || 0), 0
    ),
  }), [bookings]);

  function openBookingModal() {
    setError("");
    setSelectedCustomer(null);
    setCustomerSearch("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setRoomId("");
    setTotalAmount(0);
    setNotes("");
    setAvailableRooms([]);

    // Default dates: today and tomorrow
    setCheckIn(today);
    setCheckOut(getNextDate(today));

    setModal(true);
  }

  function handleCheckInChange(value: string) {
    setCheckIn(value);

    // Automatically correct checkout if it is not after check-in
    if (value && checkOut <= value) {
      setCheckOut(getNextDate(value));
    }

    // Previous availability is no longer valid
    setAvailableRooms([]);
    setRoomId("");
    setTotalAmount(0);
    setError("");
  }

  function handleCheckOutChange(value: string) {
    setCheckOut(value);

    // Previous availability is no longer valid
    setAvailableRooms([]);
    setRoomId("");
    setTotalAmount(0);
    setError("");
  }

  async function checkAvailability() {
    try {
      setError("");

      if (!checkIn || !checkOut || checkOut <= checkIn) {
        setError("Check-out date must be after check-in date.");
        return;
      }

      setAvailableRooms([]);
      setRoomId("");
      setTotalAmount(0);

      const rooms = await fetchAvailableRooms(checkIn, checkOut);
      setAvailableRooms(rooms);

      if (rooms.length === 0) {
        setError("No available rooms found for these dates.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Availability check failed");
    }
  }

  function chooseRoom(id: string) {
    setRoomId(id);

    const room = availableRooms.find(r => String(r.id) === id);

    if (room) {
      setTotalAmount(Number(room.price) * nights);
    }
  }

  async function handleCreateBooking(event: FormEvent) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (!checkIn || !checkOut || checkOut <= checkIn) {
        throw new Error("Please select valid check-in and check-out dates.");
      }

      let customerId = selectedCustomer?.id;

      if (!customerId) {
        if (!customerName.trim() || !customerPhone.trim()) {
          throw new Error("Customer name and phone are required.");
        }

        const newCustomer = await createBookingCustomer({
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim() || undefined,
        });

        customerId = newCustomer.id;
      }

      if (!roomId) throw new Error("Please select an available room.");
      if (totalAmount < 0) throw new Error("Invalid booking amount.");

      await createBooking({
        customer_id: customerId,
        room_id: Number(roomId),
        check_in: checkIn,
        check_out: checkOut,
        total_amount: Number(totalAmount),
        notes: notes.trim(),
      });

      setModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking creation failed");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(booking: Booking, status: Booking["status"]) {
    const due = Math.max(0, Number(booking.due_amount || 0));
    const message = status === "checked_out" && due > 0
      ? `Outstanding due: ৳${due.toLocaleString("en-BD")}\nCheck-out will be blocked until the full due is collected. Continue?`
      : status === "checked_in"
        ? `Check in ${booking.booking_number}? The room will automatically be marked Occupied.`
        : `Change booking ${booking.booking_number} to ${statusLabel[status]}?`;
    const confirmed = window.confirm(message);

    if (!confirmed) return;

    try {
      setError("");
      await updateBookingStatus(booking.id, status);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed");
    }
  }

  function openPayment(booking: Booking) {
    setSelectedBooking(booking);
    setPaymentAmount(Number(booking.due_amount || 0));

    setPaymentAccount(
      options.accounts[0]?.id
        ? String(options.accounts[0].id)
        : ""
    );

    setPaymentDescription(`Payment for ${booking.booking_number}`);
    setPaymentModal(true);
  }

  async function handlePayment(event: FormEvent) {
    event.preventDefault();

    if (!selectedBooking) return;

    try {
      setSaving(true);
      setError("");

      if (!paymentAccount) throw new Error("Please select a payment account.");
      if (paymentAmount <= 0) throw new Error("Enter a valid payment amount.");

      await addBookingPayment(selectedBooking.id, {
        amount: paymentAmount,
        account_id: Number(paymentAccount),
        payment_date: new Date().toISOString(),
        description: paymentDescription,
      });

      setPaymentModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">

      {/* SUNDARBANS HERO */}

      <section className="relative isolate min-h-[230px] overflow-hidden rounded-3xl bg-[#174D35]">
        <img
          src={heroImage}
          alt="Sundarbans mangrove forest"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />

        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#103D2B]/90 via-[#174D35]/65 to-transparent" />

        <div className="relative flex min-h-[230px] flex-col justify-center p-6 text-white md:p-9">
          <div className="mb-3 flex items-center gap-2 text-sm text-green-50">
            <TreePine size={18} />
            <Waves size={18} />
            Sundarbans, Bangladesh
          </div>

          <h1 className="text-2xl font-bold md:text-3xl">
            Room Bookings
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-6 text-green-50">
            Discover peaceful stays surrounded by mangrove forests.
            Manage guest reservations and resort stays in one place.
          </p>

          <button
            onClick={openBookingModal}
            className="mt-5 flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#174D35] shadow-lg transition hover:bg-[#EAF6E9]"
          >
            <Plus size={18} />
            Create New Booking
          </button>
        </div>

        <Leaf
          className="absolute bottom-5 right-7 hidden text-white/30 md:block"
          size={72}
        />
      </section>

      {/* ERROR */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Bookings", value: summary.total, icon: CalendarDays },
          { label: "Confirmed", value: summary.confirmed, icon: CheckCircle2 },
          { label: "Pending", value: summary.pending, icon: Clock },
          { label: "Payments Received", value: `৳ ${money(summary.revenue)}`, icon: Wallet },
        ].map(item => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{item.label}</p>
                <div className="rounded-xl bg-[#EAF6E9] p-2 text-[#236B45]">
                  <Icon size={20} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold text-[#174D35]">
                {loading ? "..." : item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* SEARCH AND FILTER */}

      <section className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />

          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search booking, customer, phone or room..."
            className="w-full rounded-xl border border-[#E1E9DF] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#236B45]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="flex-1 sm:flex-none rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="checked_out">Checked Out</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            onClick={loadData}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm text-[#174D35] hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      {/* BOOKING TABLE */}

      <section className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E1E9DF] p-5">
          <div>
            <h3 className="font-bold text-[#174D35]">All Reservations</h3>
            <p className="mt-1 text-xs text-gray-500">
              Guest booking and payment overview
            </p>
          </div>

          <span className="text-xs text-gray-500">
            {filteredBookings.length} bookings
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading bookings...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays className="mx-auto text-gray-300" size={42} />
            <p className="mt-3 font-semibold text-gray-600">No bookings found</p>
            <p className="mt-1 text-sm text-gray-400">
              Create your first room reservation.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-[#F5F7F1] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Booking</th>
                  <th className="px-5 py-4">Guest</th>
                  <th className="px-5 py-4">Room</th>
                  <th className="px-5 py-4">Stay Period</th>
                  <th className="px-5 py-4">Total / Paid / Due</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E1E9DF]">
                {filteredBookings.map(booking => (
                  <tr key={booking.id} className="hover:bg-[#FAFCF8]">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#174D35]">
                        {booking.booking_number}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        #{booking.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-700">
                        {booking.customer_name || "Guest"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {booking.customer_phone || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-700">
                        {booking.room_number || "—"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {booking.room_type || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-600">
                      <p>{booking.check_in?.slice(0, 10)}</p>
                      <p className="my-1 text-gray-400">to</p>
                      <p>{booking.check_out?.slice(0, 10)}</p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-700">
                        ৳ {money(booking.total_amount)}
                      </p>
                      <p className="mt-1 text-xs text-green-700">
                        Paid: ৳ {money(booking.paid_amount)}
                      </p>
                      <p className="text-xs text-orange-700">
                        Due: ৳ {money(booking.due_amount)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[booking.status] || "bg-gray-100 text-gray-700"}`}>
                        {statusLabel[booking.status] || booking.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {Number(booking.due_amount) > 0 &&
                          booking.status !== "cancelled" && (
                            <button
                              onClick={() => openPayment(booking)}
                              title="Receive payment"
                              className="rounded-lg border border-green-200 p-2 text-green-700 hover:bg-green-50"
                            >
                              <CreditCard size={16} />
                            </button>
                          )}

                        {booking.status === "pending" && (
                          <>
                            <button
                              onClick={() => changeStatus(booking, "confirmed")}
                              title="Confirm booking"
                              className="rounded-lg border border-green-200 p-2 text-green-700 hover:bg-green-50"
                            >
                              <CheckCircle2 size={16} />
                            </button>

                            <button
                              onClick={() => changeStatus(booking, "cancelled")}
                              title="Cancel booking"
                              className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}

                        {booking.status === "confirmed" && (
                          <button
                            onClick={() => changeStatus(booking, "checked_in")}
                            title="Check in"
                            className="rounded-lg border border-blue-200 px-2 py-1 text-xs text-blue-700 hover:bg-blue-50"
                          >
                            Check In
                          </button>
                        )}

                        {booking.status === "checked_in" && (
                          <button
                            onClick={() => changeStatus(booking, "checked_out")}
                            title="Check out"
                            className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"
                          >
                            Check Out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* NEW BOOKING MODAL */}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 md:p-5">
          <div className="my-auto max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E1E9DF] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-lg font-bold text-[#174D35]">
                  Create Room Booking
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Reserve a peaceful stay in the Sundarbans
                </p>
              </div>

              <button
                onClick={() => setModal(false)}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-5 p-5">

              {/* CUSTOMER */}

              <div>
                <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#174D35]">
                  <Users size={18} /> Guest Information
                </h4>

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    value={customerSearch}
                    onChange={e => {
                      setCustomerSearch(e.target.value);
                      setSelectedCustomer(null);
                    }}
                    placeholder="Search existing customer by name or phone..."
                    className="w-full rounded-xl border border-[#E1E9DF] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#236B45]"
                  />

                  {customers.length > 0 && !selectedCustomer && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-[#E1E9DF] bg-white shadow-xl">
                      {customers.map(customer => (
                        <button
                          key={customer.id}
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setCustomerSearch(`${customer.name} - ${customer.phone}`);
                            setCustomers([]);
                          }}
                          className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-3 text-left hover:bg-[#F5F7F1]"
                        >
                          <span>
                            <span className="block text-sm font-semibold text-[#174D35]">
                              {customer.name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {customer.phone}
                            </span>
                          </span>
                          <CheckCircle2 size={17} className="text-green-600" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedCustomer ? (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-3">
                    <div>
                      <p className="font-semibold text-green-800">
                        {selectedCustomer.name}
                      </p>
                      <p className="text-xs text-green-700">
                        {selectedCustomer.phone}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null);
                        setCustomerSearch("");
                      }}
                      className="text-sm text-red-600"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="Guest full name *"
                      className="rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                    />

                    <input
                      required
                      value={customerPhone}
                      onChange={e => setCustomerPhone(e.target.value)}
                      placeholder="Phone number *"
                      className="rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                    />

                    <input
                      type="email"
                      value={customerEmail}
                      onChange={e => setCustomerEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45] sm:col-span-2"
                    />
                  </div>
                )}
              </div>

              {/* DATES */}

              <div>
                <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#174D35]">
                  <CalendarDays size={18} /> Stay Dates
                </h4>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-medium text-gray-600">
                      Check-in
                    </label>

                    <input
                      type="date"
                      required
                      value={checkIn}
                      onChange={e => handleCheckInChange(e.target.value)}
                      className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-gray-600">
                      Check-out
                    </label>

                    <input
                      type="date"
                      required
                      min={checkIn}
                      value={checkOut}
                      onChange={e => handleCheckOutChange(e.target.value)}
                      className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={checkAvailability}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#236B45] py-3 text-sm font-semibold text-[#236B45] hover:bg-[#F0F6ED]"
                >
                  <Search size={17} />
                  Check Available Rooms
                </button>
              </div>

              {/* AVAILABLE ROOMS */}

              {availableRooms.length > 0 && (
                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#174D35]">
                    <BedDouble size={18} /> Available Rooms
                  </h4>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {availableRooms.map(room => (
                      <button
                        type="button"
                        key={room.id}
                        onClick={() => chooseRoom(String(room.id))}
                        className={`rounded-xl border p-4 text-left transition ${
                          roomId === String(room.id)
                            ? "border-[#236B45] bg-[#EEF5EA] ring-2 ring-[#236B45]/20"
                            : "border-[#E1E9DF] hover:border-[#236B45]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#174D35]">
                            Room {room.room_number}
                          </span>

                          {roomId === String(room.id) && (
                            <CheckCircle2 size={18} className="text-green-700" />
                          )}
                        </div>

                        <p className="mt-1 text-xs text-gray-500">
                          {room.room_type}
                        </p>

                        <p className="mt-3 font-semibold text-[#236B45]">
                          ৳ {money(room.price)}
                          <span className="text-xs font-normal text-gray-500">
                            {" "}/ night
                          </span>
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {availableRooms.length === 0 && (
                <p className="rounded-xl bg-[#F5F7F1] p-3 text-xs text-gray-500">
                  Select your dates and check availability to view rooms.
                </p>
              )}

              {/* PRICE */}

              {roomId && (
                <div className="rounded-xl border border-[#E1E9DF] bg-[#F5F7F1] p-4">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Stay duration</span>
                    <span>{nights} night(s)</span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm text-gray-600">
                    <span>Room price × nights</span>
                    <span>৳ {money(totalAmount)}</span>
                  </div>

                  <label className="mt-4 block text-xs font-semibold text-[#174D35]">
                    Total Booking Amount (৳)
                  </label>

                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={totalAmount}
                    onChange={e => setTotalAmount(Number(e.target.value))}
                    className="mt-2 w-full rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                  />
                </div>
              )}

              {/* NOTES */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600">
                  Booking Notes
                </label>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Special requests or additional information..."
                  className="w-full resize-none rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3 border-t border-[#E1E9DF] pt-4">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-xl border border-[#E1E9DF] px-5 py-3 text-sm font-medium text-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !roomId}
                  className="rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#174D35] disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}

      {paymentModal && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E1E9DF] p-5">
              <div>
                <h3 className="font-bold text-[#174D35]">Receive Payment</h3>
                <p className="mt-1 text-xs text-gray-500">
                  {selectedBooking.booking_number}
                </p>
              </div>

              <button
                onClick={() => setPaymentModal(false)}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handlePayment} className="space-y-4 p-5">
              <div className="rounded-xl bg-[#F5F7F1] p-4">
                <p className="text-xs text-gray-500">Outstanding Due</p>
                <p className="mt-1 text-2xl font-bold text-orange-700">
                  ৳ {money(selectedBooking.due_amount)}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Payment Amount (৳)
                </label>

                <input
                  type="number"
                  required
                  min="0.01"
                  max={Number(selectedBooking.due_amount)}
                  step="0.01"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Receive Into
                </label>

                <select
                  required
                  value={paymentAccount}
                  onChange={e => setPaymentAccount(e.target.value)}
                  className="w-full rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                >
                  <option value="">Select account</option>

                  {options.accounts.map(account => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={paymentDescription}
                onChange={e => setPaymentDescription(e.target.value)}
                placeholder="Payment description"
                className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
              />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3 border-t border-[#E1E9DF] pt-4">
                <button
                  type="button"
                  onClick={() => setPaymentModal(false)}
                  className="rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Processing..." : "Receive Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
