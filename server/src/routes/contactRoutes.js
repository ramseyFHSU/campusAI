const router = require('express').Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const limits = require('../middleware/rateLimit');
const c = require('../controllers/contactController');
const { contactRules } = require('../validators/contactValidators');

router.post('/', limits.contact, contactRules, validate, c.submit);
router.get('/', auth, authorize('admin'), c.list);
router.delete('/:id', auth, authorize('admin'), c.remove);

module.exports = router;
