const express = require('express');

const router = express.Router();

const { registerUser, loginUser, verifyEmail, getUsers } = require('../controller/authController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);   
router.get('/users',protect,admin, getUsers);
router.post('/verify-email', verifyEmail);

module.exports = router;


