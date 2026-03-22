const { supabaseAdmin } = require('../services/supabase');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * Returns the authenticated user's wallet balance.
 * @param {import('express').Request} req - Express request (req.user from authenticate)
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getBalance = async (req, res, next) => {
  try {
    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('wallet_balance')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return sendError(res, 'User not found', 404);
    }

    return sendSuccess(res, { balance: parseFloat(user.wallet_balance) || 0 });
  } catch (err) {
    console.error('[walletController.getBalance] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Returns paginated transaction history for the authenticated user.
 * Placeholder: returns empty array until Phase 4 (transactions table not yet created).
 * @param {import('express').Request} req - Request with query { page, limit }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getTransactions = async (req, res, next) => {
  try {
    // Transactions table will be created in Phase 4. Return empty for now.
    return sendSuccess(res, { transactions: [], total: 0, page: 1 });
  } catch (err) {
    console.error('[walletController.getTransactions] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

module.exports = { getBalance, getTransactions };
