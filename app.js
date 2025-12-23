// src/app.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Configurations
const Database = require('./config/database');
const redis = require('./config/redis');
const webSocketService = require('./services/webSocketService');

// Import routes
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

// Initialize express app
const app = express();
const server = http.createServer(app);

// Initialize WebSocket
webSocketService.initialize(server);

// Middleware
app.use(helmet()); // Security headers
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        services: {
            database: database.connection.readyState === 1 ? 'connected' : 'disconnected',
            redis: redis.client.connected ? 'connected' : 'disconnected',
            websocket: webSocketService.io ? 'connected' : 'disconnected'
        }
    });
});

// API Routes
app.use('/products', productRoutes);
app.use('/order', orderRoutes);
app.use('/payment', paymentRoutes);

// WebSocket test endpoint
app.get('/ws-test', (req, res) => {
    res.sendFile(__dirname + '/public/ws-test.html');
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found'
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`
    🚀 Server is running!
    🌐 Port: ${PORT}
    📡 Environment: ${process.env.NODE_ENV}
    🗄️  Database: ${Database.connection.readyState === 1 ? 'Connected ✅' : 'Disconnected ❌'}
    🔴 Redis: ${redis.client.connected ? 'Connected ✅' : 'Disconnected ❌'}
    
    📚 API Endpoints:
    GET  /health              - Health check
    GET  /products            - Get all products (Redis cached)
    POST /products/seed       - Seed products
    POST /order/create        - Create order
    GET  /order/:id           - Get order details (Redis cached)
    POST /payment/checkout    - Process payment
    GET  /ws-test             - WebSocket test page
    
    ⚡ WebSocket Events:
    - Connect to ws://localhost:${PORT}
    - Emit 'register' with userId
    - Emit 'subscribe-to-order' with orderId
    - Receive 'order_status_updated' events
    `);
});

module.exports = { app, server };