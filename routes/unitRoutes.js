import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createUnit,
  getUnits,
  getUnitById,
  updateUnit,
  deleteUnit,
} from "../controllers/unitController.js";
import { validate } from "../middleware/validate.js";
import { unitSchema } from "../validation/schemas.js";

const router = express.Router({ mergeParams: true }); // Merge params to access propertyId from parent route

router.use(requireAuth);

router.post("/", validate(unitSchema), createUnit);
router.get("/", getUnits);
router.get("/:unitId", getUnitById);
router.put("/:id", validate(unitSchema), updateUnit);
router.delete("/:id", deleteUnit);

export default router;
