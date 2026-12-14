const { body } = require('express-validator');

exports.contactRules = [
  body('name')
    .isString().withMessage('Name is required.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email')
    .isString().withMessage('Enter a valid email address.')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('Enter a valid email address.')
    .isLength({ max: 254 }).withMessage('That email address is too long.'),
  body('subject').optional().isString().trim().isLength({ max: 150 }).withMessage('Subject must be 150 characters or fewer.'),
  body('message')
    .isString().withMessage('Message is required.')
    .bail()
    .trim()
    .isLength({ min: 10, max: 5000 }).withMessage('Message must be between 10 and 5,000 characters.'),
];
