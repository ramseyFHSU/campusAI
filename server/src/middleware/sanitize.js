/**
 * Strip MongoDB operator keys ("$gt", "a.b") from request input so values like
 * `?category[$ne]=x` or `{ "email": { "$gt": "" } }` can never reach a query.
 */
function clean(value) {
  if (Array.isArray(value)) {
    value.forEach(clean);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) delete value[key];
      else clean(value[key]);
    }
  }
  return value;
}

module.exports = function sanitize(req, _res, next) {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
