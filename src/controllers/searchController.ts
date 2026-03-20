import { PrismaClient } from "@prisma/client";
import { Request, Response } from "express";

const prisma = new PrismaClient();

export const searchProducts = async (req: Request, res: Response) => {
  try {
    const { query, page = 1, limit = 10 } = req.query;

    if (!query) {
      return res.status(400).json({ message: "Missing search query" });
    }

    const skip = (Number(page) - 1) * Number(limit);

    const pipeline = [
      {
        $search: {
          index: "productSearch",
          text: {
            query,
            path: ["name", "description", "company", "category", "tags"],
            fuzzy: {
              maxEdits: 2,
              prefixLength: 2,
            },
          },
        },
      },
      { $skip: skip },
      { $limit: Number(limit) },
      {
        $project: {
          _id: 1,
          name: 1,
          company: 1,
          category: 1,
          description: 1,
          priceCents: 1,
          stock: 1,
          unit: 1,
          discount: 1,
          status: 1,
          images: 1,
          availability: 1,
          rating: 1,
          tags: 1,
          score: { $meta: "searchScore" },
        },
      },
    ];

    const result = await prisma.$runCommandRaw({
      aggregate: "Product",
      pipeline,
      cursor: {},
    });

    const products = (result as any)?.cursor?.firstBatch || [];

    // Compute availability if missing
    const productsWithAvailability = products.map((p: any) => ({
      ...p,
      availability: p.availability !== undefined ? p.availability : (p.stock ?? 0) > 0,
    }));

    return res.status(200).json({
      success: true,
      data: productsWithAvailability,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        count: productsWithAvailability.length,
      },
    });
  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({ message: "Search failed", error: err instanceof Error ? err.message : err });
  }
};

