import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
} from "../controllers/propertyController.js";
import { validate } from "../middleware/validate.js";
import { propertySchema } from "../validation/schemas.js";

const router = express.Router();

router.use(requireAuth); // Apply authentication middleware to all routes

router.post("/", validate(propertySchema), createProperty);
router.get("/", getProperties);
router.get("/:id", getPropertyById);
router.put("/:id", validate(propertySchema), updateProperty);
router.delete("/:id", deleteProperty);

export default router;
