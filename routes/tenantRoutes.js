import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createTenant,
  getTenant,
  deleteTenant,
} from "../controllers/tenantController.js";

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", createTenant);
router.get("/", getTenant);
router.delete("/:id", deleteTenant);

export default router;
