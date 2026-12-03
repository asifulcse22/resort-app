import { Router } from "express";
import {
  getReportsSummary,
  getMonthlyTrends,
  getCategoryBreakdown,
  getRoomTypeOccupancy,
} from "./reports.controller";
import { authenticateToken, allowRoles } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);
router.use(allowRoles("owner", "admin", "manager", "accountant"));

router.get("/summary", getReportsSummary);
router.get("/trends", getMonthlyTrends);
router.get("/categories", getCategoryBreakdown);
router.get("/occupancy", getRoomTypeOccupancy);

export default router;
