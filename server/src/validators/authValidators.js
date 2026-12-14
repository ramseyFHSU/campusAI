const { body } = require('express-validator');

// Lower-case and trim only. (Earlier versions also stripped dots and "+tags"
// from Gmail addresses; see the login controller for how those accounts
// still sign in.)
const email = (field = 'email') =>
  body(field)
    .isString().withMessage('Enter a valid email address.')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('Enter a valid email address.')
    .isLength({ max: 254 }).withMessage('That email address is too long.');

const name = () =>
  body('name')
    .isString().withMessage('Name is required.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.');

// bcrypt only reads the first 72 bytes of a password.
const newPassword = (field) =>
  body(field)
    .isString().withMessage('Password is required.')
    .bail()
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('Password must be 72 characters or fewer.');

exports.registerRules = [name(), email(), newPassword('password')];

exports.loginRules = [
  email(),
  body('password').isString().withMessage('Password is required.').bail().notEmpty().withMessage('Password is required.'),
];

exports.updateMeRules = [name().optional(), email().optional()];

exports.changePasswordRules = [
  body('currentPassword').isString().withMessage('Enter your current password.').bail().notEmpty().withMessage('Enter your current password.'),
  newPassword('newPassword'),
];

exports.adminUpdateUserRules = [
  name().optional(),
  email().optional(),
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be "user" or "admin".'),
];
