import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createTenant,
  getTenant,
  deleteTenant,
  moveOutTenant,
} from "../controllers/tenantController.js";
import { validate } from "../middleware/validate.js";
import { tenantSchema } from "../validation/schemas.js";

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", validate(tenantSchema), createTenant);
router.get("/", getTenant);
router.patch("/:id/move-out", moveOutTenant);
router.delete("/:id", deleteTenant);

export default router;
