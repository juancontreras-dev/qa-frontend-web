/**
 * Build a success response envelope.
 * @param {*} data - Response payload
 * @param {string} requestId - Correlation/request ID
 * @returns {{ data: *, meta: { timestamp: string, requestId: string } }}
 */
const success = (data, requestId) => ({
  data,
  meta: {
    timestamp: new Date().toISOString(),
    requestId
  }
});

/**
 * Build an error response envelope.
 * @param {string} message - Human-readable error message
 * @param {string} requestId - Correlation/request ID
 * @param {Object} [fields] - Per-field validation error messages
 * @returns {{ error: { message: string, fields?: Object }, meta: { timestamp: string, requestId: string } }}
 */
const fail = (message, requestId, fields) => {
  const error = { message };
  if (fields) {
    error.fields = fields;
  }
  return {
    error,
    meta: {
      timestamp: new Date().toISOString(),
      requestId
    }
  };
};

module.exports = { success, fail };
