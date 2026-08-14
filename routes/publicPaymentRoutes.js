import express from "express";
import {
  getPaymentByToken,
  initiateStkPush,
  mpesaCallback,
} from "../controllers/publicPaymentController.js";


const router = express.Router();

router.get('/:payToken', getPaymentByToken);
router.post('/:payToken/stkpush', initiateStkPush);
router.post('/callback', mpesaCallback);

export default router;