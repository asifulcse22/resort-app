import { Router } from "express";
import {
  getPosItems,
  createPosItem,
  updatePosItem,
  deletePosItem,
  getPosOrders,
  createPosOrder,
  updateOrderStatus,
} from "./pos.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// Menu Items
router.get("/items", getPosItems);
router.post("/items", allowRoles("owner", "admin", "manager"), createPosItem);
router.put("/items/:id", allowRoles("owner", "admin", "manager"), updatePosItem);
router.delete("/items/:id", allowRoles("owner", "admin"), deletePosItem);

// Orders
router.get("/orders", getPosOrders);
router.post("/orders", allowRoles("owner", "admin", "manager", "receptionist"), createPosOrder);
router.patch("/orders/:id/status", allowRoles("owner", "admin", "manager", "receptionist"), updateOrderStatus);

export default router;
