const { logger } = require('../utils/logger');

/** @constant {number} Maximum number of retry attempts */
const MAX_RETRIES = 3;

/** @constant {number} Base delay in milliseconds for exponential backoff */
const BASE_DELAY_MS = 100;

/**
 * Execute an async operation with exponential backoff retry logic.
 * Delays: 100ms, 400ms, 1600ms (100 * 4^attempt).
 * @param {Function} operation - Async function to execute
 * @param {Object} [options] - Retry options
 * @param {number} [options.maxRetries=3] - Maximum retry attempts
 * @param {number} [options.baseDelay=100] - Base delay in ms
 * @returns {Promise<*>} Result of the operation
 * @throws {Error} Last error after all retries exhausted
 */
const withRetry = async (operation, options = {}) => {
  const maxRetries = options.maxRetries || MAX_RETRIES;
  const baseDelay = options.baseDelay || BASE_DELAY_MS;
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(4, attempt);
        logger.warn('Retry attempt', {
          attempt: attempt + 1,
          maxRetries,
          delayMs: delay,
          error: error.message
        });
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
};

module.exports = { withRetry, MAX_RETRIES, BASE_DELAY_MS };
