/**
 * The real SDMS backend uses TWO different response shapes depending on
 * which controller you hit:
 *
 *  - auth / donations / needs / matches / admin controllers return FLAT
 *    JSON: { success, message, user, token, donation, donations, ... }
 *    (the actual data lives as sibling keys next to "success")
 *
 *  - beneficiary / allocation controllers return a NESTED envelope:
 *    { success, message, data, meta } (the actual data lives inside "data")
 *
 * Rather than special-case this in every component, every API function
 * in this folder returns its data through this normalizer so the rest
 * of the app always works with a single predictable shape:
 *
 *   { success, message, payload, meta }
 *
 * "payload" is either the nested `data` field (if present) or the whole
 * response body minus success/message (for flat responses).
 */
export function normalizeResponse(responseData) {
  const { success, message, data, meta, ...rest } = responseData;

  if (data !== undefined) {
    // Nested-envelope style (beneficiary/allocation)
    return { success, message, payload: data, meta: meta ?? null };
  }

  // Flat style (auth/donations/needs/matches/admin) - everything else
  // besides success/message IS the payload
  return { success, message, payload: rest, meta: null };
}

/**
 * Extracts a usable error message from any Axios error thrown by the
 * real backend, including express-validator's { errors: [{field, message}] }
 * shape used on validation failures.
 */
export function extractErrorMessage(error) {
  const body = error?.response?.data;
  if (!body) return error?.message || 'Something went wrong. Please try again.';

  if (Array.isArray(body.errors) && body.errors.length > 0) {
    return body.errors.map((e) => e.message).join(', ');
  }

  return body.message || 'Something went wrong. Please try again.';
}
