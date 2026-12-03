import { Router } from "express";
import { askGemini, getAiHistory } from "./ai.controller";
import { authenticateToken } from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

router.post("/chat", askGemini);
router.get("/history", getAiHistory);

export default router;
