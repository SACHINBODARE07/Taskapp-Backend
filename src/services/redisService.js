// src/services/redisService.js
const redis = require('../config/redis');

class RedisService {
    constructor() {
        this.prefix = 'task:';
        this.productCacheTTL = 300; // 5 minutes
        this.orderCacheTTL = 600; // 10 minutes
    }

    // Product caching
    async getProducts() {
        const key = `${this.prefix}products`;
        const cached = await redis.get(key);
        return cached ? JSON.parse(cached) : null;
    }

    async setProducts(products) {
        const key = `${this.prefix}products`;
        await redis.set(key, JSON.stringify(products), this.productCacheTTL);
    }

    async invalidateProducts() {
        const key = `${this.prefix}products`;
        await redis.del(key);
    }

    // Order caching
    async getOrder(orderId) {
        const key = `${this.prefix}order:${orderId}`;
        const cached = await redis.get(key);
        return cached ? JSON.parse(cached) : null;
    }

    async setOrder(orderId, order) {
        const key = `${this.prefix}order:${orderId}`;
        await redis.set(key, JSON.stringify(order), this.orderCacheTTL);
    }

    async invalidateOrder(orderId) {
        const key = `${this.prefix}order:${orderId}`;
        await redis.del(key);
    }

    // Pattern-based invalidation
    async invalidatePattern(pattern) {
        // In production, use SCAN command for large datasets
        // This is simplified for demo
        const keys = await redis.keys(pattern);
        if (keys.length > 0) {
            await redis.del(...keys);
        }
    }
}

module.exports = new RedisService();