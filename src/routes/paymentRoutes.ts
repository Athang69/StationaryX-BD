import express, { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { createOrder, verifyPayment } from "../controllers/razorpayController";

const router:Router = express.Router();
router.post("/payments/create", authMiddleware, createOrder);
router.post("/payments/verify", authMiddleware, verifyPayment);

export default router;

