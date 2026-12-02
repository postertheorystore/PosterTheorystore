import pool from "../config/db.js";
import cloudinary from "../config/cloudinary.js";
const validSpans = ["short", "tall", "wide"];
const validStatuses = ["draft", "published", "hidden"];
const validateReview = (body) => {
    const customer_name = String(body.customer_name || "").trim();
    const review_text = String(body.review_text || "").trim();
    const rating = Number(body.rating);
    const span = body.span || "short";
    const status = body.status || "published";
    const image_url = body.image_url
        ? String(body.image_url).trim()
        : null;
    if (!customer_name || !review_text) {
        return { error: "Customer name and review text are required" };
    }
    if (customer_name.length > 150) {
        return { error: "Customer name must be under 150 characters" };
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return { error: "Rating must be between 1 and 5" };
    }
    if (!validSpans.includes(span)) {
        return { error: "Invalid review layout" };
    }
    if (!validStatuses.includes(status)) {
        return { error: "Invalid review status" };
    }
    return {
        customer_name,
        review_text,
        rating,
        span,
        status,
        image_url,
    };
};
export const uploadReviewImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image",
            });
        }
        const result = await new Promise((resolve, reject) => {
            cloudinary.uploader
                .upload_stream({
                folder: "poster-theory/reviews",
                resource_type: "image",
                transformation: [
                    { quality: "auto", fetch_format: "auto" },
                ],
            }, (error, uploadedImage) => {
                if (error)
                    return reject(error);
                resolve(uploadedImage);
            })
                .end(req.file.buffer);
        });
        return res.status(200).json({
            message: "Image uploaded successfully",
            image_url: result.secure_url,
            public_id: result.public_id,
        });
    }
    catch (error) {
        console.error("Review image upload error:", error);
        return res.status(500).json({
            message: "Failed to upload review image",
        });
    }
};
// Public: published reviews only
export const getPublicReviews = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT
        id,
        customer_name AS name,
        review_text AS quote,
        image_url AS image,
        rating,
        span
      FROM reviews
      WHERE status = 'published'
      ORDER BY created_at DESC
    `);
        res.json(result.rows);
    }
    catch (error) {
        console.error("Get public reviews error:", error);
        res.status(500).json({ error: "Failed to fetch reviews" });
    }
};
// Admin: all reviews
export const getAdminReviews = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT *
      FROM reviews
      ORDER BY created_at DESC
    `);
        res.json(result.rows);
    }
    catch (error) {
        console.error("Get admin reviews error:", error);
        res.status(500).json({ error: "Failed to fetch reviews" });
    }
};
// Admin: create review
export const createReview = async (req, res) => {
    try {
        const review = validateReview(req.body);
        if ("error" in review) {
            return res.status(400).json({ error: review.error });
        }
        const result = await pool.query(`
      INSERT INTO reviews (
        customer_name,
        review_text,
        rating,
        image_url,
        span,
        status,
        source
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'admin')
      RETURNING *
      `, [
            review.customer_name,
            review.review_text,
            review.rating,
            review.image_url,
            review.span,
            review.status,
        ]);
        res.status(201).json(result.rows[0]);
    }
    catch (error) {
        console.error("Create review error:", error);
        res.status(500).json({ error: "Failed to create review" });
    }
};
// Admin: update review
export const updateReview = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: "Invalid review ID" });
        }
        const review = validateReview(req.body);
        if ("error" in review) {
            return res.status(400).json({ error: review.error });
        }
        const result = await pool.query(`
      UPDATE reviews
      SET
        customer_name = $1,
        review_text = $2,
        rating = $3,
        image_url = $4,
        span = $5,
        status = $6,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
      RETURNING *
      `, [
            review.customer_name,
            review.review_text,
            review.rating,
            review.image_url,
            review.span,
            review.status,
            id,
        ]);
        if (!result.rowCount) {
            return res.status(404).json({ error: "Review not found" });
        }
        res.json(result.rows[0]);
    }
    catch (error) {
        console.error("Update review error:", error);
        res.status(500).json({ error: "Failed to update review" });
    }
};
// Admin: change review status
export const updateReviewStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status } = req.body;
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: "Invalid review ID" });
        }
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: "Invalid review status" });
        }
        const result = await pool.query(`
      UPDATE reviews
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
      `, [status, id]);
        if (!result.rowCount) {
            return res.status(404).json({ error: "Review not found" });
        }
        res.json(result.rows[0]);
    }
    catch (error) {
        console.error("Update review status error:", error);
        res.status(500).json({ error: "Failed to update review status" });
    }
};
// Admin: delete review
export const deleteReview = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: "Invalid review ID" });
        }
        const result = await pool.query("DELETE FROM reviews WHERE id = $1 RETURNING id", [id]);
        if (!result.rowCount) {
            return res.status(404).json({ error: "Review not found" });
        }
        res.json({ message: "Review deleted successfully" });
    }
    catch (error) {
        console.error("Delete review error:", error);
        res.status(500).json({ error: "Failed to delete review" });
    }
};
