const { body } = require('express-validator');

const text = (field, label, { min, max }) =>
  body(field)
    .isString().withMessage(`${label} is required.`)
    .bail()
    .trim()
    .isLength({ min, max }).withMessage(`${label} must be between ${min} and ${max} characters.`);

const listField = (field, label) =>
  body(field)
    .optional()
    .custom((value) => Array.isArray(value) || typeof value === 'string')
    .withMessage(`${label} must be a list or a comma-separated string.`);

const fields = {
  name: () => text('name', 'Tool name', { min: 2, max: 100 }),
  description: () => text('description', 'Description', { min: 10, max: 1000 }),
  purpose: () => text('purpose', 'Purpose', { min: 10, max: 1000 }),
  url: () =>
    body('url')
      .isString().withMessage('A link to the tool is required.')
      .bail()
      .trim()
      .isLength({ max: 500 }).withMessage('The tool link is too long.')
      .isURL({ protocols: ['http', 'https'], require_protocol: true })
      .withMessage('Enter a full link starting with http:// or https://.'),
  category: () => body('category').optional().isString().trim().isLength({ max: 40 }).withMessage('Category is too long.'),
  adminNotes: () => body('adminNotes').optional().isString().trim().isLength({ max: 1000 }).withMessage('Notes must be 1000 characters or fewer.'),
};

const lists = [listField('mainUsers', 'Main users'), listField('capabilities', 'Capabilities'), listField('tags', 'Tags')];

exports.createToolRules = [fields.name(), fields.description(), fields.purpose(), fields.url(), fields.category(), ...lists];

// Updates are partial: every field is optional but validated when present.
exports.updateToolRules = [
  fields.name().optional(),
  fields.description().optional(),
  fields.purpose().optional(),
  fields.url().optional(),
  fields.category(),
  fields.adminNotes(),
  body('status').optional().isIn(['pending', 'approved', 'rejected']).withMessage('Invalid status.'),
  ...lists,
];

exports.statusRules = [
  body('status').isIn(['pending', 'approved', 'rejected']).withMessage('Invalid status.'),
  fields.adminNotes(),
];
