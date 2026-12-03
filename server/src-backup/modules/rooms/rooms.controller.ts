
import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";

const roomSchema = z.object({
  room_number: z.string().trim().min(1).max(30),
  room_type: z.string().trim().min(1).max(100),
  price: z.coerce.number().min(0).max(9999999999),
  status: z.enum(["available", "occupied", "maintenance", "inactive"]),
  description: z.string().trim().max(2000).optional().nullable(),
});

function validId(value: unknown): number | null {
  if (typeof value !== "string") {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

// GET: All rooms
export async function getRooms(_req: Request, res: Response) {
  try {
    const result = await pool.query(`
      SELECT
        id,
        room_number,
        room_type,
        price,
        status,
        description,
        created_at
      FROM rooms
      ORDER BY room_number ASC
    `);

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get rooms error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load rooms",
    });
  }
}

// POST: Create room
export async function createRoom(req: Request, res: Response) {
  const parsed = roomSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid room information",
      errors: parsed.error.flatten(),
    });
  }

  const room = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO rooms
        (room_number, room_type, price, status, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        room.room_number,
        room.room_type,
        room.price,
        room.status,
        room.description || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Room created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This room number already exists",
      });
    }

    console.error("Create room error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create room",
    });
  }
}

// PUT: Update room
export async function updateRoom(req: Request, res: Response) {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid room ID",
    });
  }

  const parsed = roomSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid room information",
      errors: parsed.error.flatten(),
    });
  }

  const room = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE rooms
       SET room_number = $1,
           room_type = $2,
           price = $3,
           status = $4,
           description = $5
       WHERE id = $6
       RETURNING *`,
      [
        room.room_number,
        room.room_type,
        room.price,
        room.status,
        room.description || null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    return res.json({
      success: true,
      message: "Room updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This room number already exists",
      });
    }

    console.error("Update room error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update room",
    });
  }
}

// DELETE: Delete room if it has no booking history
export async function deleteRoom(req: Request, res: Response) {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid room ID",
    });
  }

  try {
    const bookingCheck = await pool.query(
      "SELECT 1 FROM bookings WHERE room_id = $1 LIMIT 1",
      [id]
    );

    if (bookingCheck.rowCount && bookingCheck.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "This room has booking history. Change its status to inactive instead.",
      });
    }

    const result = await pool.query(
      "DELETE FROM rooms WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    return res.json({
      success: true,
      message: "Room deleted successfully",
    });
  } catch (error) {
    console.error("Delete room error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete room",
    });
  }
}
