import express, { Router } from "express";
import { SendOTPController, VerifyOTPController } from "../controllers/otpController";
import { SigninController, SignupController } from "../controllers/authController";
import { authAccessMiddleware } from "../middlewares/authAccessMiddleware";

const router:Router = express.Router();

router.post("/send_otp", SendOTPController);
router.post("/verify_otp", VerifyOTPController);

router.post("/signin", SigninController);
router.post("/signup", SignupController);


export default router;
