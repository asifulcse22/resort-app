
import { Router } from "express";

import {
  getAccountingSummary,
  getAccountingTransactions,
  getAccountingOptions,
  createTransfer
} from "./accounting.controller";

import {
  authenticateToken,
  allowRoles
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.use(
  allowRoles("owner", "admin", "manager", "accountant")
);

router.get("/summary", getAccountingSummary);
router.get("/transactions", getAccountingTransactions);
router.get("/options", getAccountingOptions);
router.post("/transfer", createTransfer);

export default router;
