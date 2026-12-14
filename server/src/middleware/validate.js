const { validationResult } = require('express-validator');
const HttpError = require('../utils/httpError');

/**
 * Run after express-validator rules. Responds with one readable `message`
 * (what the UI shows) plus the full `errors` list.
 */
module.exports = function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map(({ path, msg }) => ({ field: path, msg }));
  const error = new HttpError(400, errors[0].msg);
  error.errors = errors;
  next(error);
};
