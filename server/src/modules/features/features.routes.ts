import { Router } from "express";
import {
  getProfitPrediction,
  scanReceipt,
  saveScannedExpense,
  getCashFlowPrediction,
  getRoomOccupancyAnalytics,
  getBudgetAlerts,
  setBudget,
  getAuditTrail,
  generateNotificationLink,
  getBranches,
} from "./features.controller";
import { authenticateToken } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// 1. AI Profit Predictor
router.get("/profit-prediction", getProfitPrediction);

// 2. Smart Receipt Scanner
router.post("/scan-receipt", scanReceipt);
router.post("/save-scanned-expense", saveScannedExpense);

// 3. Cash Flow Prediction
router.get("/cashflow", getCashFlowPrediction);

// 4. Room Occupancy Analytics
router.get("/occupancy-analytics", getRoomOccupancyAnalytics);

// 5. Smart Budget Alerts
router.get("/budgets", getBudgetAlerts);
router.post("/budgets", setBudget);

// 6. Audit Trail
router.get("/audit-trail", getAuditTrail);

// 8. WhatsApp / SMS Notification
router.post("/notifications/link", generateNotificationLink);

// 9. Multi-Branch Management
router.get("/branches", getBranches);

export default router;
