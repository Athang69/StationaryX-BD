import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const authAccessMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers['authorization']?.split(" ")[1]; 
    if (!token) {
      return res.status(401).json({ message: "Authorization header missing" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
    const user = await prisma.users.findUnique({
      where: { id: decoded.id },
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied: Admins only" });
    }
    (req as any).userId = user.id;
    next();
  } catch (err) {
    console.error("authAccessMiddleware error:", err);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
