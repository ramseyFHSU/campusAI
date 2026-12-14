/** Helpers for turning untrusted query-string values into safe query inputs. */

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Only accept plain strings; arrays/objects from `?a[b]=c` become ''. */
const asString = (value, maxLength = 200) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

/** Case-insensitive "contains" match that treats user input literally. */
const containsRegex = (value) => new RegExp(escapeRegex(value), 'i');

/** Case-insensitive exact match. */
const exactRegex = (value) => new RegExp(`^${escapeRegex(value)}$`, 'i');

function pagination(query, { defaultLimit = 12, maxLimit = 50 } = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

const pageCount = (total, limit) => Math.ceil(total / limit) || 1;

module.exports = { escapeRegex, asString, containsRegex, exactRegex, pagination, pageCount };
