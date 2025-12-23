// src/controllers/paymentController.js
const paymentService = require('../services/paymentService');
const logger = require('../utils/logger');

class PaymentController {
    async checkout(req, res) {
        try {
            const { orderId, paymentMethod = 'credit_card' } = req.body;

            if (!orderId) {
                return res.status(400).json({
                    success: false,
                    error: 'orderId is required'
                });
            }

            logger.info(`Processing payment for order: ${orderId}`);

            const result = await paymentService.processPayment(orderId, {
                paymentMethod,
                timestamp: new Date()
            });

            res.json({
                success: result.success,
                message: result.message,
                orderId,
                paymentId: result.paymentId,
                status: result.orderStatus
            });
        } catch (error) {
            logger.error('Payment checkout error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Payment processing failed'
            });
        }
    }

    async getPaymentStatus(req, res) {
        try {
            const { orderId } = req.params;
            const status = await paymentService.getPaymentStatus(orderId);
            
            res.json({
                success: true,
                ...status
            });
        } catch (error) {
            logger.error('Error getting payment status:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to get payment status'
            });
        }
    }
}

module.exports = new PaymentController();