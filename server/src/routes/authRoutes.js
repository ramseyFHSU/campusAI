const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const limits = require('../middleware/rateLimit');
const c = require('../controllers/authController');
const { registerRules, loginRules, updateMeRules, changePasswordRules } = require('../validators/authValidators');

router.post('/register', limits.register, registerRules, validate, c.register);
router.post('/login', limits.loginByAddress, limits.loginByAccount, loginRules, validate, c.login);
router.get('/me', auth, c.me);
router.put('/me', auth, updateMeRules, validate, c.updateMe);
router.put('/me/avatar', auth, limits.contributions, upload.image('avatar'), c.uploadAvatar);
router.delete('/me/avatar', auth, c.removeAvatar);
router.put('/me/password', auth, limits.passwordChange, changePasswordRules, validate, c.changePassword);

module.exports = router;
