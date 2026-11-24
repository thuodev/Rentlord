import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createPayment,
  getPayments,
  markPaidManually,
} from "../controllers/paymentController.js";
import { validate } from "../middleware/validate.js";
import { paymentSchema } from "../validation/schemas.js";

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", validate(paymentSchema), createPayment);
router.get("/", getPayments);
router.patch("/:id/mark-paid", validate(paymentSchema), markPaidManually);

export default router;
