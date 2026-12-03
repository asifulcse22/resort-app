import { Router } from "express";
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "./suppliers.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.get("/", getSuppliers);
router.post("/", allowRoles("owner", "admin", "manager"), createSupplier);
router.put("/:id", allowRoles("owner", "admin", "manager"), updateSupplier);
router.delete("/:id", allowRoles("owner", "admin"), deleteSupplier);

export default router;
