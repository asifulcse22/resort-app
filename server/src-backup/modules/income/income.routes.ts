
import { Router } from "express";
import {
  getIncome,
  createIncome,
  getIncomeSummary,
  getIncomeOptions
} from "./income.controller";

import {
  authenticateToken,
  allowRoles
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);
router.use(allowRoles("owner", "admin", "manager", "accountant"));

router.get("/summary", getIncomeSummary);
router.get("/options", getIncomeOptions);
router.get("/", getIncome);
router.post("/", createIncome);

export default router;
