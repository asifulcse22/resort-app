import { Router } from "express";
import {
  getBookings,
  getBookingById,
  getAvailableRooms,
  searchCustomers,
  createBookingCustomer,
  getBookingOptions,
  createBooking,
  updateBooking,
  updateBookingStatus,
  addBookingPayment,
} from "./bookings.controller";

import {
  authenticateToken,
  allowRoles,
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// Booking form data
router.get("/options", getBookingOptions);

// Room availability
router.get("/availability", getAvailableRooms);

// Customer search and create
router.get("/customers/search", searchCustomers);
router.post(
  "/customers",
  allowRoles("owner", "admin", "manager", "receptionist"),
  createBookingCustomer
);

// Booking list and create
router.get("/", getBookings);
router.post(
  "/",
  allowRoles("owner", "admin", "manager", "receptionist"),
  createBooking
);

// Booking details and updates
router.get("/:id", getBookingById);
router.put(
  "/:id",
  allowRoles("owner", "admin", "manager", "receptionist"),
  updateBooking
);
router.patch(
  "/:id/status",
  allowRoles("owner", "admin", "manager", "receptionist"),
  updateBookingStatus
);

// Booking payments
router.post(
  "/:id/payments",
  allowRoles("owner", "admin", "manager", "accountant", "receptionist"),
  addBookingPayment
);

export default router;