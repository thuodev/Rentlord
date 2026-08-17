import express from "express";
import {
  getPaymentPage,
  getPaymentStatus,
  initiateStkPush,
  mpesaCallback,
} from "../controllers/publicPaymentController.js";

const router = express.Router();

router.get("/:payToken", getPaymentPage);
router.get("/:payToken/status", getPaymentStatus);
router.post("/:payToken/stkpush", initiateStkPush);
router.post("/callback", mpesaCallback);

export default router;
