import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import connect from "./config/db";
import { Router } from "express";

const app: Application = express();

// Import routes
import homeRoutes from "./routes/homeRoutes";
import authRoutes from "./routes/authRoutes";
import paymentRoutes from "./routes/paymentRoutes"


// Middlewares
app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Connect to database
connect();

// Setup Routes
app.get("/", (req: Request, res: Response) => {
  res.send("Welcome to the stationaryX API");
});

app.use("/api/v1",authRoutes)
app.use("/api/v1", homeRoutes);
app.use("/api/v1", paymentRoutes);
// Start Server

export default app;
