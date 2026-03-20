import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import { userSchema } from "../validation/schema";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
const prisma = new PrismaClient();

export const SigninController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: "Email ID and password are required"
      })
    }
    const user = await prisma.users.findUnique({
      where: {
        email
      }
    })
    if (!user) {
      return res.status(404).json({
        message: "User with given email number does not exist"
      })
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({
        message: "Phone number or password is incorrect"
      })
    }

    const token = jwt.sign({
      id: user.id
    }, process.env.JWT_SECRET || "se3ret_key_default", { expiresIn: "1d" });

    res.status(200).json({
      message: "Signin successful",
      token: token
    })
  } catch (error) {
    next(error);
  }
};

export const SignupController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = userSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({
        message: "Invalid request data",
        error: parsedData.error.flatten()
      })
    }
    const email = parsedData.data.email;
    const phone = parsedData.data.phone;
    const role = parsedData.data.role;
    const name = parsedData.data.name;
    const password = parsedData.data.password;

    const hashedPassword = await bcrypt.hash(password, process.env.SALT_ROUNDS ? parseInt(process.env.SALT_ROUNDS) : 10);
    const existingUser = await prisma.users.findFirst({
      where: {
        OR: [
          { phone },
          ...(email ? [{ email }] : []),
        ]
      }
    })
    if (existingUser) {
      if (existingUser.phone === phone) {
        return res.json({
          message: "User with given phone number already exists"
        })
      }
      if (existingUser.email === email) {
        return res.json({
          message: "User with given email already exists"
        })
      }
    }
    await prisma.users.create({
      data: {
        email,
        password: hashedPassword,
        phone,
        role,
        name
      }
    })
    res.status(201).json({
      message: "User created successfully and you are signed up!"
    })
  } catch (error) {
    next(error);
  }
};