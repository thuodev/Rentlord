import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getDashboardSummary,
  getPaymentsOverview,
} from "../controllers/dashboardController.js";

const router = express.Router();

router.use(requireAuth);
router.get("/summary", getDashboardSummary);
router.get("/payments", getPaymentsOverview);

export default router;
