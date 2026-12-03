
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  BedDouble,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  DoorOpen,
} from "lucide-react";

import {
  fetchRooms,
  createRoom,
  updateRoom,
  deleteRoom,
  type Room,
  type RoomInput,
  type RoomStatus,
} from "../../services/rooms";

const emptyForm: RoomInput = {
  room_number: "",
  room_type: "Deluxe",
  price: 0,
  status: "available",
  description: "",
};

const statusLabels: Record<RoomStatus, string> = {
  available: "Available",
  occupied: "Occupied",
  maintenance: "Maintenance",
  inactive: "Inactive",
};

const statusClasses: Record<RoomStatus, string> = {
  available: "bg-green-100 text-green-700",
  occupied: "bg-amber-100 text-amber-700",
  maintenance: "bg-orange-100 text-orange-700",
  inactive: "bg-gray-100 text-gray-600",
};

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [form, setForm] = useState<RoomInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadRooms() {
    try {
      setLoading(true);
      setError("");
      const data = await fetchRooms();
      setRooms(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load rooms"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  const counts = useMemo(() => ({
    total: rooms.length,
    available: rooms.filter((r) => r.status === "available").length,
    occupied: rooms.filter((r) => r.status === "occupied").length,
    maintenance: rooms.filter((r) => r.status === "maintenance").length,
  }), [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const matchesSearch =
        room.room_number.toLowerCase().includes(search.toLowerCase()) ||
        room.room_type.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" || room.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [rooms, search, filter]);

  function openAddModal() {
    setEditingRoom(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(room: Room) {
    setEditingRoom(room);
    setForm({
      room_number: room.room_number,
      room_type: room.room_type,
      price: Number(room.price),
      status: room.status,
      description: room.description || "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.room_number.trim() || !form.room_type.trim()) {
      setError("Room number and room type are required");
      return;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0) {
      setError("Enter a valid room price");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload: RoomInput = {
        ...form,
        room_number: form.room_number.trim(),
        room_type: form.room_type.trim(),
        price: Number(form.price),
        description: form.description.trim(),
      };

      if (editingRoom) {
        await updateRoom(editingRoom.id, payload);
      } else {
        await createRoom(payload);
      }

      setModalOpen(false);
      setEditingRoom(null);
      setForm(emptyForm);
      await loadRooms();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save room"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(room: Room) {
    const confirmed = window.confirm(
      `Delete room ${room.room_number}? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteRoom(room.id);
      await loadRooms();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete room"
      );
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BedDouble className="text-[#236B45]" size={25} />
            <h2 className="text-2xl font-bold text-[#174D35]">
              Room Management
            </h2>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Manage resort rooms, pricing and availability
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174D35]"
        >
          <Plus size={18} />
          Add New Room
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Close error">
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Rooms", value: counts.total, color: "text-[#174D35]" },
          { label: "Available", value: counts.available, color: "text-green-700" },
          { label: "Occupied", value: counts.occupied, color: "text-amber-700" },
          { label: "Maintenance", value: counts.maintenance, color: "text-orange-700" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* SEARCH AND FILTER */}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E1E9DF] bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search room number or type..."
            className="w-full rounded-xl border border-[#E1E9DF] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#236B45]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="flex-1 sm:flex-none rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#236B45]"
          >
            <option value="all">All Status</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={loadRooms}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm text-[#174D35] hover:bg-[#F5F7F1]"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {/* ROOM TABLE */}

      <div className="overflow-hidden rounded-2xl border border-[#E1E9DF] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E1E9DF] p-5">
          <h3 className="font-bold text-[#25372D]">
            All Rooms
          </h3>
          <span className="text-xs text-gray-500">
            {filteredRooms.length} rooms
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading rooms...
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-12 text-center">
            <DoorOpen className="mx-auto text-gray-300" size={42} />
            <p className="mt-3 font-semibold text-gray-600">
              No rooms found
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Add your first resort room to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#F5F7F1] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Room</th>
                  <th className="px-5 py-4">Room Type</th>
                  <th className="px-5 py-4">Price / Night</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E1E9DF]">
                {filteredRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-[#FAFCF8]">
                    <td className="px-5 py-4 font-semibold text-[#174D35]">
                      {room.room_number}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {room.room_type}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      ৳ {new Intl.NumberFormat("en-BD").format(Number(room.price))}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[room.status]}`}>
                        {statusLabels[room.status]}
                      </span>
                    </td>

                    <td className="max-w-[180px] truncate px-5 py-4 text-gray-500">
                      {room.description || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(room)}
                          title="Edit room"
                          className="rounded-lg border border-[#E1E9DF] p-2 text-[#236B45] hover:bg-[#EEF5EA]"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(room)}
                          title="Delete room"
                          className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-[#E1E9DF] p-5">
              <div>
                <h3 className="text-lg font-bold text-[#174D35]">
                  {editingRoom ? "Edit Room" : "Add New Room"}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Enter the room information below
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Room Number *
                  </label>
                  <input
                    required
                    value={form.room_number}
                    onChange={(e) =>
                      setForm({ ...form, room_number: e.target.value })
                    }
                    placeholder="e.g. 101"
                    className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Room Type *
                  </label>
                  <select
                    value={form.room_type}
                    onChange={(e) =>
                      setForm({ ...form, room_type: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                  >
                    <option>Standard</option>
                    <option>Deluxe</option>
                    <option>Premium</option>
                    <option>Family</option>
                    <option>Suite</option>
                    <option>Couple</option>
                    <option>Cottage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Price Per Night (৳) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Room Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as RoomStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#E1E9DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                  >
                    <option value="available">Available</option>
                    <option value="occupied">Occupied</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Room details..."
                  className="w-full resize-none rounded-xl border border-[#E1E9DF] px-4 py-3 text-sm outline-none focus:border-[#236B45]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E1E9DF] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E1E9DF] px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#236B45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#174D35] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingRoom
                      ? "Update Room"
                      : "Save Room"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
