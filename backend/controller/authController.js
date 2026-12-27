
const { randomInt } = require('node:crypto');
const User = require('../model/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
}

// @desc    Register a new user
const registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }


    // Hash the password before saving to database
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);


    // Create new user
    const user = await User.create({
      name,
      email,
      password : hashedPassword,
    });

    await sendVerificationCode(user);
    res.status(201).json({ email: user.email, message: 'Check your email for a verification code' });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed. Try logging in to request a code.' });
  }
};

const sendVerificationCode = async (user) => {
  const otp = String(randomInt(100000, 1000000));
  user.otp = otp;
  user.otpExpires = Date.now() + 10 * 60 * 1000;
  await user.save();
  await sendEmail(user.email, 'Verify your ShopNest email',
    'Your verification code is ' + otp + '. It expires in 10 minutes.');
};

const verifyEmail = async (req, res) => {
  const { email, otp } = req.body || {};
  if (typeof email !== 'string' || !['string', 'number'].includes(typeof otp) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ message: 'Enter your email and six-digit code' });
  }

  try {
    const user = await User.findOneAndUpdate(
      { email, verified: false, otp: String(otp), otpExpires: { $gt: new Date() } },
      { $set: { verified: true }, $unset: { otp: 1, otpExpires: 1 } }
    );
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }
    res.json({ message: 'Email verified. You can now log in.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// login user
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email }).select('+otpExpires');
    if (user && (await bcrypt.compare(password, user.password))) {
      if (!user.verified) {
        if (!user.otpExpires || user.otpExpires <= Date.now()) {
          await sendVerificationCode(user);
        }
        return res.status(403).json({ message: 'Verify your email using the code sent to your inbox' });
      }
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
    });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
} catch (error) {
  res.status(500).json({ message: 'Server error' });
}
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password'); // Exclude password field
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  verifyEmail,
  getUsers,
};
