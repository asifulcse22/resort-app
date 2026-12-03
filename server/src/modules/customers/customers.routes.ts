import { Router } from "express";
import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "./customers.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.get("/", getCustomers);
router.get("/:id", getCustomerById);
router.post("/", allowRoles("owner", "admin", "manager", "receptionist"), createCustomer);
router.put("/:id", allowRoles("owner", "admin", "manager", "receptionist"), updateCustomer);
router.delete("/:id", allowRoles("owner", "admin"), deleteCustomer);

export default router;
