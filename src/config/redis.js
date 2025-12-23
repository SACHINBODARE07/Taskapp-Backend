// src/config/redis.js
const Redis = require('redis');
require('dotenv').config();

class RedisClient {
    constructor() {
        this.client = Redis.createClient({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD || '',
            retry_strategy: function(options) {
                if (options.error && options.error.code === 'ECONNREFUSED') {
                    return new Error('The server refused the connection');
                }
                if (options.total_retry_time > 1000 * 60 * 60) {
                    return new Error('Retry time exhausted');
                }
                if (options.attempt > 10) {
                    return undefined;
                }
                return Math.min(options.attempt * 100, 3000);
            }
        });

        this.client.on('connect', () => {
            console.log('✅ Redis connected successfully');
        });

        this.client.on('error', (err) => {
            console.error('❌ Redis error:', err);
        });
    }

    async get(key) {
        return new Promise((resolve, reject) => {
            this.client.get(key, (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    async set(key, value, expiry = 3600) {
        return new Promise((resolve, reject) => {
            this.client.setex(key, expiry, value, (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    async del(key) {
        return new Promise((resolve, reject) => {
            this.client.del(key, (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    async flush() {
        return new Promise((resolve, reject) => {
            this.client.flushdb((err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
}

module.exports = new RedisClient();