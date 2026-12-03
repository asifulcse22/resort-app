
const API_URL = "http://localhost:5000/api";

export type RoomStatus =
  | "available"
  | "occupied"
  | "maintenance"
  | "inactive";

export interface Room {
  id: number;
  room_number: string;
  room_type: string;
  price: string | number;
  status: RoomStatus;
  description: string | null;
  created_at?: string;
}

export interface RoomInput {
  room_number: string;
  room_type: string;
  price: number;
  status: RoomStatus;
  description: string;
}

async function roomRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = sessionStorage.getItem("resort360_token");

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Room request failed");
  }

  return result as T;
}

export async function fetchRooms(): Promise<Room[]> {
  const result = await roomRequest<{ success: boolean; data: Room[] }>(
    "/rooms"
  );

  return result.data;
}

export async function createRoom(
  room: RoomInput
): Promise<Room> {
  const result = await roomRequest<{ success: boolean; data: Room }>(
    "/rooms",
    {
      method: "POST",
      body: JSON.stringify(room),
    }
  );

  return result.data;
}

export async function updateRoom(
  id: number,
  room: RoomInput
): Promise<Room> {
  const result = await roomRequest<{ success: boolean; data: Room }>(
    `/rooms/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(room),
    }
  );

  return result.data;
}

export async function deleteRoom(id: number): Promise<void> {
  await roomRequest(`/rooms/${id}`, {
    method: "DELETE",
  });
}
