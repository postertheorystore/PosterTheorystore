import { Router } from "express";
import { getPublicReviews } from "../controllers/reviewController.js";
const router = Router();
router.get("/", getPublicReviews);
export default router;
