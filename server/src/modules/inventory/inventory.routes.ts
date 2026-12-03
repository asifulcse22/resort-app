import { Router } from "express";
import {
  getInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  adjustStock,
  getStockLogs,
} from "./inventory.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.get("/", getInventory);
router.get("/logs", getStockLogs);
router.post("/", allowRoles("owner", "admin", "manager"), createInventoryItem);
router.put("/:id", allowRoles("owner", "admin", "manager"), updateInventoryItem);
router.delete("/:id", allowRoles("owner", "admin"), deleteInventoryItem);
router.post("/:id/stock", allowRoles("owner", "admin", "manager"), adjustStock);

export default router;
