import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { getDefaultShopId } from "./postController";
const prisma = new PrismaClient();

export const createSlot = async (req: Request, res: Response) => {
  try {
    const { date, slots } = req.body;

    if (!date || !slots || !Array.isArray(slots)) {
      return res.status(400).json({ message: "date and slots array are required" });
    }

    const createdSlots = await prisma.slot.createMany({
      data: slots.map((s: any) => ({
        date,
        slot: s.time,
        capacity: s.capacity,
        bookedCount: 0,
      })),
    });

    return res.status(201).json({ message: "Slots created", createdSlots });
  } catch (err) {
    console.error("createSlot error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getSlotsByDate = async (req: Request, res: Response) => {
  try {
    const { date } = req.params;
    if (!date) {
      return res.status(400).json({ message: "Date is required" });
    }

    const slots = await prisma.slot.findMany({
      where: { date },
      orderBy: { slot: "asc" },
    });

    return res.status(200).json({
      message: "Slots fetched successfully",
      slots,
    });
  } catch (err) {
    console.error("getSlotsByDate error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const bookSlot = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const slot = await prisma.slot.findUnique({ where: { id } });

    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    if (slot.bookedCount >= slot.capacity) {
      return res.status(400).json({ message: "Slot is fully booked" });
    }

    const updatedSlot = await prisma.slot.update({
      where: { id },
      data: { bookedCount: { increment: 1 } },
    });

    return res.status(200).json({
      message: "Slot booked successfully",
      slot: updatedSlot,
    });
  } catch (err) {
    console.error("bookSlot error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
