import { Request, Response } from "express"
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const deleteUserData = async (req:Request, res:Response)=>{
  const userId = req.userId;
  try{
  const user = await prisma.users.delete({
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
      message:"User deleted successfully",
    })
  }
}catch(e){
  res.status(500).json({
    message:"Internal server error",
    error:e
  })
}
}

export const deleteAddressData = async (req: Request, res: Response) => {
  const userId = req.userId;
  const { addressId } = req.body;

  if (!addressId) {
    return res.status(400).json({ message: "addressId is required" });
  }

  try {
    const address = await prisma.address.deleteMany({
      where: {
        id: addressId,
        userId: userId as string,
      },
    });

    if (address.count === 0) {
      return res.status(404).json({
        message: "Address not found or not owned by this user",
      });
    }

    return res.status(200).json({
      message: "Address deleted successfully",
    });
  } catch (e) {
    return res.status(500).json({
      message: "Internal server error",
      error: e,
    });
  }
};

export const deleteProductData = async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "Product id is required in URL params" });
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { shop: true },
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.shop.ownerId !== userId) {
      return res.status(403).json({ message: "Access denied: you do not own this product" });
    }
    await prisma.product.delete({
      where: { id },
    });

    return res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("deleteProduct error:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export const cancelOrder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.status === "CANCELLED") {
      return res.status(400).json({ message: "Order already cancelled" });
    }

    const cancelledOrder = await prisma.order.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return res.json(cancelledOrder);
  } catch (err) {
    console.error("cancelOrder error:", err);
    return res.status(500).json({ message: "Failed to cancel order" });
  }
};