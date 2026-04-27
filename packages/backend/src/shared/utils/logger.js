/**
 * Structured JSON logger for server-side logging.
 * Outputs JSON lines to stdout/stderr with level, message, timestamp, and context.
 */

/**
 * Format and output a structured log entry.
 * @param {'info'|'warn'|'error'} level - Log level
 * @param {string} message - Log message
 * @param {Object} [context={}] - Additional structured context
 */
const log = (level, message, context = {}) => {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...context
  };
  const output = JSON.stringify(entry);
  if (level === 'error') {
    console.error(output);
  } else {
    console.log(output);
  }
};

const logger = {
  /**
   * Log an informational message.
   * @param {string} message
   * @param {Object} [context]
   */
  info: (message, context) => log('info', message, context),

  /**
   * Log a warning message.
   * @param {string} message
   * @param {Object} [context]
   */
  warn: (message, context) => log('warn', message, context),

  /**
   * Log an error message.
   * @param {string} message
   * @param {Object} [context]
   */
  error: (message, context) => log('error', message, context)
};

module.exports = { logger };
