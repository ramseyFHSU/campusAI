const { body } = require('express-validator');

const title = () =>
  body('title')
    .isString().withMessage('Title is required.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 150 }).withMessage('Title must be between 3 and 150 characters.');

const content = () =>
  body('content')
    .isString().withMessage('Story content is required.')
    .bail()
    .trim()
    .isLength({ min: 20, max: 10000 }).withMessage('Your story must be between 20 and 10,000 characters.');

const relatedTool = () =>
  body('relatedTool')
    .optional({ values: 'falsy' })
    .isMongoId().withMessage('The selected tool is not valid.');

exports.createStoryRules = [title(), content(), relatedTool()];
exports.updateStoryRules = [title().optional(), content().optional(), relatedTool()];

exports.commentRules = [
  body('text')
    .isString().withMessage('Write a comment before posting.')
    .bail()
    .trim()
    .isLength({ min: 1, max: 1000 }).withMessage('Comments must be between 1 and 1000 characters.'),
];
