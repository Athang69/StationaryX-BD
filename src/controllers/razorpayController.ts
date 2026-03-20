// controllers/paymentController.ts
import { PrismaClient } from "@prisma/client";
import { PaymentStatus } from "@prisma/client";
import Razorpay from "razorpay";
import crypto from "crypto";
import { Request, Response } from "express";

const prisma = new PrismaClient();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export const createOrder = async (req:Request, res:Response) => {
  try {
    const userId = String(req.userId)
    const { orderId, amount } = req.body; 

    const options = {
      amount: amount * 100, 
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    };

    const razorpayOrder = await razorpay.orders.create(options);

    const payment = await prisma.payment.create({
      data: {
        userId,
        orderId,
        provider: "razorpay",
        amountCents:Number(razorpayOrder.amount),
        currency: razorpayOrder.currency,
        status: "INITIATED",
      },
    });

    res.json({
      razorpayOrder,
      paymentId: payment.id,
    });
  } catch (err) {
    console.error("Error creating Razorpay order:", err);
    res.status(500).json({ error: "Error creating order" });
  }
};

export const verifyPayment = async (req:Request, res:Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentId } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body.toString())
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      // ✅ Success → update Payment record
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          providerPaymentId: razorpay_payment_id,
          status: PaymentStatus.SUCCESS
        },
      });

      res.json({ status: "ok" });
    } else {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: "FAILED" },
      });

      res.status(400).json({ status: "verification_failed" });
    }
  } catch (err) {
    console.error("Error verifying Razorpay payment:", err);
    res.status(500).json({ error: "Error verifying payment" });
  }
};