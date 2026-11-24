import express from "express";
import {
  getPaymentPage,
  getPaymentStatus,
  initiateStkPush,
  mpesaCallback,
} from "../controllers/publicPaymentController.js";
import { validate } from "../middleware/validate.js";
import { stkPushSchema } from "../validation/schemas.js";

const router = express.Router();

router.get("/:payToken", getPaymentPage);
router.get("/:payToken/status", getPaymentStatus);
router.post("/:payToken/stkpush", validate(stkPushSchema), initiateStkPush);
router.post("/callback", mpesaCallback);

export default router;
