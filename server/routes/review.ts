import { Router } from "express";
import { getPublicReviews } from "../controllers/reviewController.ts";

const router = Router();

router.get("/", getPublicReviews);

export default router;