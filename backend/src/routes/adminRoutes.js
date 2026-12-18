import express from "express";
import { getAdminStats, getAllUsers } from "../controllers/adminController.js";
import { protect, isAdmin } from "../middleware/auth.js";

const router = express.Router();

// Is file ke saare routes sirf Admin ke liye hain
router.use(protect, isAdmin);

router.get("/stats", getAdminStats);
router.get("/users", getAllUsers);

export default router;