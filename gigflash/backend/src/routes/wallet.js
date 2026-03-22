const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { getBalance, getTransactions } = require('../controllers/walletController');

const router = express.Router();

/**
 * @route   GET /api/v1/wallet/balance
 * @desc    Get the authenticated user's wallet balance
 * @access  Protected
 */
router.get('/balance', authenticate, getBalance);

/**
 * @route   GET /api/v1/wallet/transactions
 * @desc    Get paginated transaction history
 * @access  Protected
 */
router.get('/transactions', authenticate, getTransactions);

module.exports = { walletRouter: router };
