// src/services/paymentService.js
const Order = require('../models/order');
const webSocketService = require('./webSocketService');
const redisService = require('./redisService');

class PaymentService {
    constructor() {
        this.successRate = parseFloat(process.env.PAYMENT_SUCCESS_RATE) || 0.8;
    }

    async processPayment(orderId, paymentData) {
        try {
            // Simulate payment processing delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Random success/failure based on configured rate
            const isSuccess = Math.random() < this.successRate;
            
            const order = await Order.findOne({ orderId });
            if (!order) {
                throw new Error('Order not found');
            }

            if (order.status !== 'pending') {
                throw new Error(`Order is already ${order.status}`);
            }

            if (isSuccess) {
                // Payment successful
                order.status = 'paid';
                order.paidAt = new Date();
                order.paymentId = this.generatePaymentId();
                
                await order.save();
                
                // Invalidate cache
                await redisService.invalidateOrder(orderId);
                
                // Emit WebSocket event
                webSocketService.emitOrderStatusUpdate(orderId, 'paid');
                
                return {
                    success: true,
                    paymentId: order.paymentId,
                    message: 'Payment successful',
                    orderStatus: order.status
                };
            } else {
                // Payment failed
                order.status = 'failed';
                order.failedAt = new Date();
                await order.save();
                
                // Invalidate cache
                await redisService.invalidateOrder(orderId);
                
                // Emit WebSocket event
                webSocketService.emitOrderStatusUpdate(orderId, 'failed');
                
                return {
                    success: false,
                    message: 'Payment failed. Please try again.',
                    orderStatus: order.status
                };
            }
        } catch (error) {
            console.error('Payment processing error:', error);
            throw error;
        }
    }

    generatePaymentId() {
        return `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    async getPaymentStatus(orderId) {
        const order = await Order.findOne({ orderId }).select('status paymentId paidAt');
        if (!order) {
            throw new Error('Order not found');
        }
        
        return {
            orderId,
            status: order.status,
            paymentId: order.paymentId,
            paidAt: order.paidAt
        };
    }
}

module.exports = new PaymentService();