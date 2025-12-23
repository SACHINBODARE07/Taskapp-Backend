// src/controllers/orderController.js
const Order = require('../models/order');
const Product = require('../models/product');
const redisService = require('../services/redisService');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

class OrderController {
    async createOrder(req, res) {
        try {
            const { userId, products, shippingAddress, notes } = req.body;

            // Validate required fields
            if (!userId || !products || !Array.isArray(products) || products.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid request. userId and products array are required'
                });
            }

            // Fetch product details and validate
            const productDetails = [];
            let subtotal = 0;

            for (const item of products) {
                const product = await Product.findOne({ productId: item.productId });
                if (!product) {
                    return res.status(404).json({
                        success: false,
                        error: `Product ${item.productId} not found`
                    });
                }

                if (product.stock < item.qty) {
                    return res.status(400).json({
                        success: false,
                        error: `Insufficient stock for product ${product.name}`
                    });
                }

                const itemTotal = product.price * item.qty;
                subtotal += itemTotal;

                productDetails.push({
                    productId: product.productId,
                    name: product.name,
                    quantity: item.qty,
                    price: product.price,
                    total: itemTotal
                });
            }

            // Calculate totals
            const tax = subtotal * 0.1; // 10% tax
            const shipping = 10.00; // Fixed shipping cost
            const totalAmount = subtotal + tax + shipping;

            // Generate unique order ID
            const orderId = `ORD_${Date.now()}_${uuidv4().slice(0, 8)}`;

            // Create order
            const order = new Order({
                orderId,
                userId,
                products: productDetails,
                subtotal,
                tax,
                shipping,
                totalAmount,
                shippingAddress,
                notes,
                status: 'pending'
            });

            await order.save();

            logger.info(`Order created: ${orderId} for user: ${userId}`);

            res.status(201).json({
                success: true,
                message: 'Order created successfully',
                order: {
                    orderId: order.orderId,
                    userId: order.userId,
                    products: order.products,
                    subtotal: order.subtotal,
                    tax: order.tax,
                    shipping: order.shipping,
                    totalAmount: order.totalAmount,
                    status: order.status,
                    createdAt: order.createdAt
                }
            });
        } catch (error) {
            logger.error('Error creating order:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to create order'
            });
        }
    }

    async getOrderById(req, res) {
        try {
            const { id } = req.params;

            // Try to get from cache first
            const cachedOrder = await redisService.getOrder(id);
            if (cachedOrder) {
                logger.info(`Order ${id} served from cache`);
                return res.json({
                    success: true,
                    fromCache: true,
                    order: cachedOrder
                });
            }

            // Get from database
            const order = await Order.findOne({ orderId: id });
            
            if (!order) {
                return res.status(404).json({
                    success: false,
                    error: 'Order not found'
                });
            }

            // Cache the order
            await redisService.setOrder(id, order);

            logger.info(`Order ${id} served from database`);
            res.json({
                success: true,
                fromCache: false,
                order: {
                    orderId: order.orderId,
                    userId: order.userId,
                    products: order.products,
                    amount: order.totalAmount,
                    status: order.status,
                    subtotal: order.subtotal,
                    tax: order.tax,
                    shipping: order.shipping,
                    createdAt: order.createdAt,
                    paidAt: order.paidAt
                }
            });
        } catch (error) {
            logger.error('Error getting order:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch order'
            });
        }
    }

    async getUserOrders(req, res) {
        try {
            const { userId } = req.params;
            const orders = await Order.find({ userId })
                .sort({ createdAt: -1 })
                .select('orderId totalAmount status createdAt');

            res.json({
                success: true,
                count: orders.length,
                orders
            });
        } catch (error) {
            logger.error('Error getting user orders:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch user orders'
            });
        }
    }
}

module.exports = new OrderController();