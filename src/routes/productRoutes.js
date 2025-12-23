// src/routes/productRoutes.js
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

/**
 * @route   GET /products
 * @desc    Get all products with Redis caching
 * @access  Public
 */
router.get('/', productController.getAllProducts);

/**
 * @route   GET /products/:productId
 * @desc    Get product by ID
 * @access  Public
 */
router.get('/:productId', productController.getProductById);

/**
 * @route   POST /products/seed
 * @desc    Seed products database
 * @access  Public (should be protected in production)
 */
router.post('/seed', productController.seedProducts);

module.exports = router;