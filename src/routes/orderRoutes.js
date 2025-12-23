// src/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

/**
 * @route   POST /order/create
 * @desc    Create a new order
 * @access  Public
 */
router.post('/create', orderController.createOrder);

/**
 * @route   GET /order/:id
 * @desc    Get order details by ID with Redis caching
 * @access  Public
 */
router.get('/:id', orderController.getOrderById);

/**
 * @route   GET /order/user/:userId
 * @desc    Get all orders for a user
 * @access  Public
 */
router.get('/user/:userId', orderController.getUserOrders);

module.exports = router;