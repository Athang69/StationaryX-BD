import { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import client from "../config/twilio";
import { autogeneratePassword } from "../utils/helpers";
import bcrypt from "bcrypt";
import { otpContactSchema, otpValidationSchema } from "../validation/schema";


const prisma = new PrismaClient();

export const SendOTPController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = otpContactSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({
        message: "Invalid request data",
        error: parsedData.error.flatten()
      })
    }
    const { phone } = parsedData.data;

    const otpResponse = await client.verify.v2
      .services(process.env.TWILIO_SERVICE_SID!)
      .verifications.create({ to: phone, channel: "sms" });

    res.status(200).json({ message: "OTP sent successfully", status: otpResponse.status });
  } catch (error: any) {
    console.error(error.message);
    next(error);
  }
};

export const VerifyOTPController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = otpValidationSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({
        message: "Invalid request data",
        error: parsedData.error.flatten()
      })
    }
    const { phone, code }= parsedData.data;

    if (!phone || !code ) {
      return res.status(400).json({ message: "Phone and code are required" });
    }

    const verificationCheck = await client.verify.v2
      .services(process.env.TWILIO_SERVICE_SID!)
      .verificationChecks.create({ to: phone, code });

    if (verificationCheck.status !== "approved") {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    let user = await prisma.users.findUnique({ where: { phone } });
    const hashedPassword = await bcrypt.hash(autogeneratePassword().toString(), process.env.SALT_ROUNDS ? parseInt(process.env.SALT_ROUNDS) : 10);
    if (!user) {
      user = await prisma.users.create({
        data: {
          phone,
          password: hashedPassword
        },
      });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || "se3ret_key", {
      expiresIn: "1d",
    });

    res.status(200).json({
      message: "OTP verified, logged in",
      token,
      user,
    });
  } catch (error: any) {
    console.error(error.message);
    next(error);
  }
};
