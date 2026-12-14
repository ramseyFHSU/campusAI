const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const limits = require('../middleware/rateLimit');
const c = require('../controllers/storyController');
const { createStoryRules, updateStoryRules, commentRules } = require('../validators/storyValidators');

router.get('/', c.list);
router.get('/mine/list', auth, c.myStories);

router.post('/:id/comments', auth, limits.contributions, commentRules, validate, c.addComment);
router.delete('/:id/comments/:commentId', auth, c.removeComment);

router.get('/:id', c.getOne);
router.post('/', auth, limits.contributions, upload.media('media'), createStoryRules, validate, c.create);
router.put('/:id', auth, limits.contributions, upload.media('media'), updateStoryRules, validate, c.update);
router.delete('/:id', auth, c.remove);

module.exports = router;
