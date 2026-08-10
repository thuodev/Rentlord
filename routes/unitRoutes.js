import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createUnit,
  getUnits,
  updateUnit,
  deleteUnit,
} from "../controllers/unitController.js";

const router = express.Router({ mergeParams: true }); // Merge params to access propertyId from parent route

router.use(requireAuth);

router.post("/", createUnit);
router.get("/", getUnits);
router.get("/:id", getUnits); // Assuming you want to get a specific unit by its ID
router.put("/:id", updateUnit);
router.delete("/:id", deleteUnit);

export default router;
