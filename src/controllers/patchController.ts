import { Express } from "express"
import { Request, Response } from "express"
import { patchSchema, shopSchema } from "../validation/schema"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcrypt"

const prisma = new PrismaClient();

export const fetchDataPatch = async (req:Request, res:Response)=>{
  const parsedData = patchSchema.safeParse(req.body)
  if(!parsedData.success){
    return res.status(400).json({message:"At least one field (email, name, role) must be provided for update", 
    error:parsedData.error.flatten()
    })
  }
  const { email, name, password } = parsedData.data;
  const userId = req.userId;
  const hashedPassword = password? await bcrypt.hash(password, process.env.SALT_ROUNDS? parseInt(process.env.SALT_ROUNDS):10):undefined;
  const data = await prisma.users.findUnique({
    where:{
      id:userId as string
    }
  })
  if(!data){
    res.status(404).json({
      message:"User not found Signup to create an account"
    })
  }
  else{
    const updatedData = await prisma.users.update({
      where:{
        id:userId as string
      }, 
      data:{
        email:email??data.email,
        name:name??data.name,
        password:hashedPassword
      }
    })
    res.status(200).json({
    message:"User details updated successfully", 
    updatedData
  })
  }
  
}

export const fetchAdressPatch = async (req:Request, res:Response)=>{
  const userId = req.userId;
  console.log(userId);
  const {line1, line2, city, state, pin, coords} = req.body;
  if(!line1 || !city || !state || !pin){
    return res.status(400).json({
      message:"line1, city, state and pin are required fields"
    })
  }

  const data = await prisma.users.findUnique({
    where:{
      id:userId as string
    }
  })
  if(!data){
    res.status(404).json({
      message:"User not found Signup to create an account"
    })
  }
  else{
    const updatedData = await prisma.address.create({
      data:{
        line1,
        line2:line2??"",
        city,
        state,
        pin,
        coords:coords??"",
        user:{
          connect:{id:userId as string}
        }
      }
    })
    res.status(200).json({
    message:"Address added successfully",
    updatedData
  })
  }  
}

export const createShop = async (req: Request, res: Response) => {
  try {
    const ownerId = req.userId;
    if (!ownerId) {
      return res.status(401).json({ message: "Unauthorized: missing userId" });
    }

    const parsedData = shopSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({
        message: "Invalid input data",
        errors: parsedData.error.flatten(),
      });
    }

    const { name, contactPhone, isActive } = parsedData.data;
    const existingShop = await prisma.shop.findUnique({
      where: { ownerId: ownerId as string },
    });

    if (existingShop) {
      const updatedShop = await prisma.shop.update({
        where: { ownerId: ownerId as string },
        data: { name, contactPhone, isActive },
      });
      return res.status(200).json({
        message: "Shop updated successfully",
        shop: updatedShop,
      });
    }

    const shop = await prisma.shop.create({
      data: {
        name,
        contactPhone,
        isActive,
        ownerId: ownerId as string,
      },
    });

    return res.status(201).json({
      message: "Shop created successfully",
      shop,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export const defaultAddressPatch = async (req: Request, res: Response) => {
  const userId = req.userId as string;
  if (!userId) {
    return res.status(400).json({ message: "Not authenticated user" });
  }
  try {
    const { addressId } = req.body;
    if (!addressId) {
      return res.status(400).json({ message: "Address ID is required" });
    }
    const address = await prisma.address.findUnique({
      where: { id: addressId },
    });
    if (!address || address.userId !== userId) {
      return res.status(404).json({ message: "Address not found for the user" });
    }
    const [,updatedAddress] = await prisma.$transaction ([
      prisma.address.updateMany({
        where: { userId: userId },
        data: { isDefault: false },
      }),
      prisma.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      }),
    ])
    return res.status(200).json({ 
      message: "Default address set successfully",
      address: updatedAddress
    });
  }catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
}

export const createProduct = async (req: Request, res: Response) => {
  const userId = req.userId as string;
  if (!userId) {
    return res.status(401).json({ message: "Not authenticated user" });
  }

  try {
    const {
      sku,
      name,
      category,
      priceCents,
      currency,
      stock,
      company,
      description,
      unit,
      discount,
      status,
      rating,
      availability,
      images,
      tags,
    } = req.body;

    // Validate required fields
    if (!sku || !name || !category || priceCents == null || currency == null || stock == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Find shop owned by the user
    const shop = await prisma.shop.findUnique({ where: { ownerId: userId } });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for the user" });
    }

    // Prepare optional fields dynamically
    const optionalFields: any = {};
    if (company) optionalFields.company = company;
    if (description) optionalFields.description = description;
    if (unit) optionalFields.unit = unit;
    if (discount) optionalFields.discount = discount;
    if (status) optionalFields.status = status;
    if (rating != null) optionalFields.rating = rating;
    if (availability != null) optionalFields.availability = availability;
    if (images) optionalFields.images = images; // Json field
    if (tags) optionalFields.tags = { set: Array.isArray(tags) ? tags : [] };

    // Create the product
    const product = await prisma.product.create({
      data: {
        shopId: shop.id,
        sku,
        name,
        category,
        priceCents,
        currency,
        stock,
        ...optionalFields,
      },
    });

    return res.status(201).json({ message: "Product created successfully", product });
  } catch (error: any) {
    console.error("createProduct error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status },
    });

    return res.json(updatedOrder);
  } catch (err) {
    console.error("updateOrderStatus error:", err);
    return res.status(500).json({ message: "Failed to update order status" });
  }
};

export const updateOrder = async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const orderId = req.params.id;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existingOrder) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (existingOrder.userId !== userId) {
      return res.status(403).json({ message: "You are not allowed to edit this order" });
    }

    const {
      items,
      addressId,
      scheduledFor,
      deliverySlot,
      paymentMethod,
      status,
    } = req.body;

    const updateData: any = {};

    if (addressId) updateData.addressId = String(addressId);
    if (scheduledFor) updateData.scheduledFor = new Date(scheduledFor);
    if (deliverySlot !== undefined) updateData.deliverySlot = deliverySlot;
    if (paymentMethod) updateData.paymentMethod = paymentMethod;
    if (status) updateData.status = status;

    if (items && Array.isArray(items)) {
      const productIds = items.map((item: any) => String(item.productId));
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, priceCents: true },
      });

      const productPriceMap: Record<string, number> = {};
      products.forEach((p) => {
        if (p.priceCents == null) {
          throw new Error(`Product ${p.id} has no price`);
        }
        productPriceMap[p.id] = p.priceCents;
      });

      const orderItems = items.map((item: any) => {
        const priceCents = productPriceMap[String(item.productId)];
        if (priceCents == null) {
          throw new Error(`Product not found or has no price: ${item.productId}`);
        }
        return {
          productId: String(item.productId),
          qty: Number(item.qty),
          priceCents,
        };
      });

      const totalCents = orderItems.reduce(
        (acc, item) => acc + item.qty * item.priceCents,
        0
      );

      updateData.totalCents = totalCents;

      await prisma.orderItem.deleteMany({ where: { orderId } });
      updateData.items = { create: orderItems };
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        items: { include: { product: true } },
        address: true,
      },
    });

    return res.status(200).json({ success: true, order: updatedOrder });
  } catch (err) {
    console.error("updateOrder error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
