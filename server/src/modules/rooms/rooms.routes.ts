
import { Router } from "express";
import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "./rooms.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.get("/", getRooms);

router.post(
  "/",
  allowRoles("owner", "admin", "manager"),
  createRoom
);

router.put(
  "/:id",
  allowRoles("owner", "admin", "manager"),
  updateRoom
);

router.delete(
  "/:id",
  allowRoles("owner", "admin"),
  deleteRoom
);

export default router;
