import { Request, Response } from "express"
import { PrismaClient } from "@prisma/client";
import { getDefaultShopId } from "./postController";
const prisma = new PrismaClient();

export const getUserData = async (req:Request, res:Response)=>{
  const userId = req.userId;
  try{
  const user = await prisma.users.findUnique({
    where:{
      id: userId as string
    }
  })
  if(!user){
    return res.status(404).json({
      message:"User not found"
    })
  }
  else{
    return res.status(200).json({
      message:"User data fetched successfully",
      user
    })
  }
}catch(e){
  res.status(500).json({
    message:"Internal server error",
    error:e
  })
}
}

export const getAddressData = async (req:Request, res:Response)=>{
  const userId = req.userId;
  try{
  const address = await prisma.address.findMany({
    where:{
      userId: userId as string  
    }
  })
  if(!address){
    return res.status(404).json({
      message:"Address not found"
    })
  }
  else{
    return res.status(200).json({
      message:"Address data fetched successfully",
      address
    })
  }
}catch(e){
  res.status(500).json({
    message:"Internal server error",
    error:e
  })
}
}

// export const getAllShops = async (req: Request, res: Response) => {
//   try {
//     const shops = await prisma.shop.findMany({
//       where: {
//         isActive: true,
//       },
//       include: {
//         owner: {
//           select: {
//             id: true,
//             name: true,
//             email: true, 
//           },
//         },
//         products: {
//           select: {
//             id: true,
//             name: true,
//             price: true,
//           },
//         },
//         address: true, 
//       },
//     });

//     return res.status(200).json({
//       success: true,
//       count: shops.length,
//       data: shops,
//     });
//   } catch (e) {
//     console.error("getAllShops error:", e);
//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };


// GET /shops/:shopId/products

export const getProducts = async (req: Request, res: Response) => {
  try {
    const userId = req.userId; 
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId as string },
    });

    if (!user) {
      return res.status(403).json({ message: "User not authorized" });
    }

    const shopId  = await getDefaultShopId();
    if (!shopId) {
      return res.status(400).json({ message: "shopId is required" });
    }

    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
    });

    if (!shop || !shop.isActive) {
      return res.status(404).json({ message: "Shop not found or inactive" });
    }

    // Fetch products for the shop
    const products = await prisma.product.findMany({
      where: { shopId: shop.id },
      select: {
        id: true,
        name: true,
        company: true,
        category: true,
        priceCents: true,
        stock: true,
        status: true,
        description: true,
        unit: true,
        discount: true,
        images: true,        
        availability: true,
        rating: true,
        tags: true,
      },
    });

    const productsWithAvailability = products.map((p) => ({
      ...p,
      availability: p.availability !== undefined ? p.availability : (p.stock && p.stock > 0),
    }));

    return res.status(200).json({
      message: "Products fetched successfully",
      products: productsWithAvailability,
    });
  } catch (error) {
    console.error("getProducts error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getOneProduct = async (req: Request, res: Response) => {
  try {
    const userId = req.userId; 
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId as string },
    });

    if (!user) {
      return res.status(403).json({ message: "User not authorized" });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "Product ID is required" });
    }

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        company: true,
        category: true,
        priceCents: true,
        stock: true,
        status: true,
        description: true,
        unit: true,
        discount: true,
        images: true,       
        availability: true,
        rating: true,
        tags: true,
      },
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const productWithAvailability = {
    ...product,
    availability:
    product.availability !== undefined
      ? product.availability
      : (product.stock ?? 0) > 0, 
};


    return res.status(200).json({
      message: "Product fetched successfully",
      product: productWithAvailability,
    });
  } catch (error) {
    console.error("getOneProduct error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getPaginatedProducts = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    // Fetch products with selected fields
    const products = await prisma.product.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        company: true,
        category: true,
        priceCents: true,
        stock: true,
        status: true,
        description: true,
        unit: true,
        discount: true,
        images: true,
        availability: true,
        rating: true,
        tags: true,
      },
    });

    // Dynamically compute availability if not set
    const productsWithAvailability = products.map((p) => ({
      ...p,
      availability:
        p.availability !== undefined
          ? p.availability
          : (p.stock ?? 0) > 0,
    }));

    const totalCount = await prisma.product.count();

    return res.status(200).json({
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      totalCount,
      products: productsWithAvailability,
    });
  } catch (error) {
    console.error("getPaginatedProducts error:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export const getOrders = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: { include: { product: true } },
        user: true,
        shop: true,
        address: true,
      },
    });

    return res.json(orders);
  } catch (err) {
    console.error("getOrders error:", err);
    return res.status(500).json({ message: "Failed to fetch orders" });
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        user: true,
        shop: true,
        address: true,
      },
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    return res.json(order);
  } catch (err) {
    console.error("getOrderById error:", err);
    return res.status(500).json({ message: "Failed to fetch order" });
  }
};

export const getMyOrders = async (req: Request, res: Response) => {
  try {
    const userId = req.userId;

    const orders = await prisma.order.findMany({
      where: { userId: String(userId) },
      include: {
        items: {
          include: {
            product: true, 
          },
        },
        address: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error("getMyOrders error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

