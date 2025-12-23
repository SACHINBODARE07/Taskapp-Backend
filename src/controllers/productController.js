// src/controllers/productController.js
const Product = require('../models/product');
const redisService = require('../services/redisService');
const logger = require('../utils/logger');

class ProductController {
    async getAllProducts(req, res) {
        try {
            // Try to get from cache first
            const cachedProducts = await redisService.getProducts();
            if (cachedProducts) {
                logger.info('Products served from cache');
                return res.json({
                    success: true,
                    fromCache: true,
                    count: cachedProducts.length,
                    products: cachedProducts
                });
            }

            // If not in cache, get from database
            const products = await Product.find({})
                .select('productId name description price category stock image')
                .sort({ name: 1 })
                .lean();

            // Store in cache
            await redisService.setProducts(products);
            
            logger.info('Products served from database');
            res.json({
                success: true,
                fromCache: false,
                count: products.length,
                products
            });
        } catch (error) {
            logger.error('Error getting products:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch products'
            });
        }
    }

    async seedProducts(req, res) {
        try {
            // Check if products already exist
            const existingCount = await Product.countDocuments();
            if (existingCount > 0) {
                return res.json({
                    success: true,
                    message: 'Products already seeded',
                    count: existingCount
                });
            }

            // Load products from provided file (simulated)
            const productsData = [
                {
                    productId: 'P001',
                    name: 'Laptop',
                    description: 'High-performance laptop',
                    price: 999.99,
                    category: 'Electronics',
                    stock: 50
                },
                {
                    productId: 'P002',
                    name: 'Smartphone',
                    description: 'Latest smartphone',
                    price: 699.99,
                    category: 'Electronics',
                    stock: 100
                },
                {
                    productId: 'P003',
                    name: 'Headphones',
                    description: 'Noise-cancelling headphones',
                    price: 199.99,
                    category: 'Electronics',
                    stock: 75
                }
                // Add more products as needed
            ];

            await Product.insertMany(productsData);
            
            // Invalidate cache
            await redisService.invalidateProducts();
            
            logger.info('Products seeded successfully');
            res.status(201).json({
                success: true,
                message: 'Products seeded successfully',
                count: productsData.length
            });
        } catch (error) {
            logger.error('Error seeding products:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to seed products'
            });
        }
    }

    async getProductById(req, res) {
        try {
            const { productId } = req.params;
            const product = await Product.findOne({ productId });
            
            if (!product) {
                return res.status(404).json({
                    success: false,
                    error: 'Product not found'
                });
            }
            
            res.json({
                success: true,
                product
            });
        } catch (error) {
            logger.error('Error getting product:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch product'
            });
        }
    }
}

module.exports = new ProductController();