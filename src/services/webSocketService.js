// src/services/webSocketService.js
const socketIO = require('socket.io');

class WebSocketService {
    constructor() {
        this.io = null;
        this.clients = new Map(); // userId -> socketId mapping
    }

    initialize(server) {
        this.io = socketIO(server, {
            cors: {
                origin: "*",
                methods: ["GET", "POST"],
                credentials: true
            },
            transports: ['websocket', 'polling']
        });

        this.setupConnectionHandlers();
        console.log('✅ WebSocket service initialized');
    }

    setupConnectionHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`🔌 New client connected: ${socket.id}`);

            // Register user
            socket.on('register', (userId) => {
                this.clients.set(userId, socket.id);
                socket.join(`user:${userId}`);
                console.log(`👤 User ${userId} registered with socket ${socket.id}`);
            });

            // Listen for order status updates from clients
            socket.on('subscribe-to-order', (orderId) => {
                socket.join(`order:${orderId}`);
                console.log(`📦 Socket ${socket.id} subscribed to order ${orderId}`);
            });

            // Handle disconnection
            socket.on('disconnect', () => {
                for (const [userId, socketId] of this.clients.entries()) {
                    if (socketId === socket.id) {
                        this.clients.delete(userId);
                        console.log(`👋 User ${userId} disconnected`);
                        break;
                    }
                }
            });

            // Health check
            socket.on('ping', (callback) => {
                if (typeof callback === 'function') {
                    callback('pong');
                }
            });
        });
    }

    // Emit order status update to all subscribers
    emitOrderStatusUpdate(orderId, status) {
        const eventData = {
            orderId,
            status,
            timestamp: new Date().toISOString()
        };

        // Emit to specific order room
        this.io.to(`order:${orderId}`).emit('order_status_updated', eventData);
        
        // Also emit to the user who owns the order (if registered)
        // This would require mapping orderId to userId in real implementation

        console.log(`📢 Emitted order status update: ${orderId} -> ${status}`);
    }

    // Send notification to specific user
    sendToUser(userId, event, data) {
        const socketId = this.clients.get(userId);
        if (socketId) {
            this.io.to(socketId).emit(event, data);
        }
    }

    // Broadcast to all connected clients
    broadcast(event, data) {
        this.io.emit(event, data);
    }
}

module.exports = new WebSocketService();