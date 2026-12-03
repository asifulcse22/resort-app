
import { Router } from "express";
import {
  createExpense,
  getExpenses,
  getExpenseOptions
} from "./expense.controller";

import {
  authenticateToken,
  allowRoles
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.get(
  "/options",
  allowRoles("owner", "admin", "manager", "accountant"),
  getExpenseOptions
);

router.get(
  "/",
  allowRoles("owner", "admin", "manager", "accountant"),
  getExpenses
);

router.post(
  "/",
  allowRoles("owner", "admin", "manager", "accountant"),
  createExpense
);

export default router;
