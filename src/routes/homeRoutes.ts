import express, { Router } from "express";
import { fetchHome } from "../controllers/homeController";
import { fetchDataPatch, fetchAdressPatch, createShop, defaultAddressPatch, updateOrderStatus, createProduct, updateOrder } from "../controllers/patchController";
import { authMiddleware } from "../middlewares/authMiddleware";
import { getUserData, getAddressData, getProducts, getOneProduct, getPaginatedProducts, getOrders, getOrderById, getMyOrders } from "../controllers/getController";
import { deleteUserData, deleteAddressData, deleteProductData, cancelOrder } from "../controllers/deleteController";
import { editAddressPatch, editProductPatch, createOrder } from "../controllers/postController";
import { authAccessMiddleware } from "../middlewares/authAccessMiddleware"
import { searchProducts } from "../controllers/searchController";
import { bookSlot, createSlot, getSlotsByDate } from "../controllers/slotController";

const router: Router = express.Router();
router.get("/home", fetchHome);

router.get("/user", authMiddleware, getUserData);  //Fetches user data by userId from token
router.patch("/user", authMiddleware , fetchDataPatch) //Updates user data by userId from token
router.delete("/user", authMiddleware , deleteUserData) //Deletes user data by userId from token

router.get("/address", authMiddleware, getAddressData); //Returns all addresses of user by userId from token
router.post("/address", authMiddleware, fetchAdressPatch) //Creates a new address for userId from token
router.patch("/address/:addressId", authMiddleware, editAddressPatch) //Updates an address by addressId from req.params and userId from token dynamically
router.delete("/address", authMiddleware, deleteAddressData) //Deletes an address by addressId from body and userId from token and verifies ownership
router.patch("/default-address", authMiddleware, defaultAddressPatch) //Sets an address as default by addressId from body and userId from token and verifies ownership

// router.get("/shop", authMiddleware, getShopData)
router.post("/shop",authMiddleware, createShop) //Create Shop by userId from token and checking if shop exists, if so updates it


router.get("/shop/products", authMiddleware, getProducts) //Authenitcated EP to get all products of a shop by shopId
router.get("/shop/products/:id", authMiddleware, getOneProduct) //Authenitcated EP to get one product of a shop by productId
router.post("/shop/products",authAccessMiddleware, createProduct)  //Checks if the user is owner of the shop and then creates a product for that shop
router.patch("/shop/products/:id", authAccessMiddleware, editProductPatch) //Checks if the user is owner of the shop and then edits a product for that shop by productId dynamically
router.delete("/shop/products/:id", authAccessMiddleware, deleteProductData) 

//Product pagination Routes & Search API
router.get("/products", authMiddleware, getPaginatedProducts);
router.get("/search", authMiddleware, searchProducts);

// Order Routes
router.post("/orders", authMiddleware, createOrder); //Create an order
router.patch("/orders/:id", authMiddleware, updateOrder);
router.get("/orders", authMiddleware, getOrders); //Get all orders 
router.get("/orders/my", authMiddleware, getMyOrders); //orders/my gives the orders based on the users token
router.get("/orders/:id", authMiddleware, getOrderById); //Get single order by ID
router.patch("/orders/:id/status", authAccessMiddleware, updateOrderStatus);  //Update order status pass the auth token as Bearer <token>
router.delete("/orders/:id/cancel", authMiddleware, cancelOrder); //Cancel Order

//Slot Routes
router.post("/slots", authMiddleware, createSlot);  // Admin - create slots for a date
router.get("/slots/:date", authMiddleware, getSlotsByDate);  // User - get slots by date
router.post("/slots/:id/book", authMiddleware, bookSlot); // User - book a slot

export default router;