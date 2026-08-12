import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createPayment,
  getPayments,
  markPaidManually,
} from "../controllers/paymentController.js";

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", createPayment);
router.get("/", getPayments);
router.patch("/:id/mark-paid", markPaidManually);

export default router;
