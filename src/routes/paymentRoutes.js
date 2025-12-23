// src/routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

/**
 * @route   POST /payment/checkout
 * @desc    Process payment for an order
 * @access  Public
 */
router.post('/checkout', paymentController.checkout);

/**
 * @route   GET /payment/status/:orderId
 * @desc    Get payment status for an order
 * @access  Public
 */
router.get('/status/:orderId', paymentController.getPaymentStatus);

module.exports = router;