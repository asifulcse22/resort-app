import { Router } from "express";
import {
  getStaff,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getSalaries,
  generateMonthlyPayroll,
  paySalary,
} from "./staff.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// Employee CRUD
router.get("/", getStaff);
router.post("/", allowRoles("owner", "admin", "manager"), createEmployee);
router.put("/:id", allowRoles("owner", "admin", "manager"), updateEmployee);
router.delete("/:id", allowRoles("owner", "admin"), deleteEmployee);

// Salary / Payroll
router.get("/payroll/sheet", getSalaries);
router.post("/payroll/generate", allowRoles("owner", "admin", "manager", "accountant"), generateMonthlyPayroll);
router.post("/payroll/pay", allowRoles("owner", "admin", "manager", "accountant"), paySalary);

export default router;
