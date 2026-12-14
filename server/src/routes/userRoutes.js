const router = require('express').Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const c = require('../controllers/userController');
const { adminUpdateUserRules } = require('../validators/authValidators');

// Every route here is admin-only.
router.use(auth, authorize('admin'));
router.get('/', c.list);
router.get('/:id', c.getOne);
router.put('/:id', adminUpdateUserRules, validate, c.update);
router.delete('/:id', c.remove);

module.exports = router;
