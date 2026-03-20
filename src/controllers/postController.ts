import { Request, Response } from "express"
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const editAddressPatch = async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { addressId } = req.params;
  const updates = req.body;

  if (!addressId) {
    return res.status(400).json({ message: "addressId is required" });
  }

  try {
    const updateData: any = {};
    if (updates.line1 !== undefined) updateData.line1 = updates.line1;
    if (updates.line2 !== undefined) updateData.line2 = updates.line2;
    if (updates.city !== undefined) updateData.city = updates.city;
    if (updates.state !== undefined) updateData.state = updates.state;
    if (updates.pin !== undefined) updateData.pin = updates.pin;
    if (updates.coords !== undefined) updateData.coords = updates.coords;

    const updatedAddress = await prisma.address.updateMany({
      where: {
        id: addressId,
        userId: userId as string,
      },
      data: updateData,
    });

    if (updatedAddress.count === 0) {
      return res.status(404).json({
        message: "Address not found or not owned by this user",
      });
    }

    const freshAddress = await prisma.address.findUnique({
      where: { id: addressId },
    });

    return res.status(200).json({
      message: "Address updated successfully",
      address: freshAddress,
    });
  } catch (e) {
    console.error("editAddressPatch error:", e);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const editProductPatch = async (req: Request, res: Response) => {
  const { id } = req.params;

  const {
    name,
    company,
    description,
    category,
    priceCents,
    currency,
    stock,
    unit,
    discount,
    status,
    rating,
    availability,
    images,
    tags,
  } = req.body;

  try {
    const existingProduct = await prisma.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (company !== undefined) updateData.company = company;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (priceCents !== undefined) {
      if (priceCents < 0) return res.status(400).json({ message: "priceCents must be non-negative" });
      updateData.priceCents = priceCents;
    }
    if (currency !== undefined) updateData.currency = currency;
    if (stock !== undefined) {
      if (stock < 0) return res.status(400).json({ message: "stock must be non-negative" });
      updateData.stock = stock;
    }
    if (unit !== undefined) updateData.unit = unit;
    if (discount !== undefined) updateData.discount = discount;
    if (status !== undefined) updateData.status = status;
    if (rating !== undefined) updateData.rating = rating;
    if (availability !== undefined) updateData.availability = availability;

    if (images !== undefined) {
      if (!Array.isArray(images)) return res.status(400).json({ message: "images must be an array" });
      updateData.images = { set: images };
    }
    if (tags !== undefined) {
      if (!Array.isArray(tags)) return res.status(400).json({ message: "tags must be an array" });
      updateData.tags = { set: tags };
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error: any) {
    console.error("editProductPatch error:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

export const getDefaultShopId = async () => {
  const shop = await prisma.shop.findFirst();
  return shop?.id;
};

export const createOrder = async (req: Request, res: Response) => {
  try {
    const userId = req.userId; 
    const { items, addressId, scheduledFor, deliverySlot, paymentMethod } = req.body;

    const shopId = await getDefaultShopId();

    if (!userId || !addressId) {
      return res.status(400).json({ message: "userId and addressId are required" });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "Order must contain at least one item" });
    }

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

    //@ts-ignore
    const totalCents = orderItems.reduce((acc, item) => acc + item.qty * item.priceCents, 0);

    // ✅ Create order
    const order = await prisma.order.create({
      data: {
        userId: String(userId),
        shopId: String(shopId),
        addressId: String(addressId),
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        deliverySlot: deliverySlot || null,
        paymentMethod,
        paymentStatus: "PENDING",
        status: "PLACED",
        totalCents,
        items: { create: orderItems },
      },
      include: {
        items: { include: { product: true } },
        address: true,
      },
    });

    return res.status(201).json({ success: true, order });
  } catch (err) {
    console.error("createOrder error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};