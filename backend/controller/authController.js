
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

    
    // imlement jwt authentication and token generation
    
    
    // Hash the password before saving to database
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);


    // Create new user
    const user = await User.create({
      name,
      email,
      password : hashedPassword,
    });

    if(user){
        // otp sending and verification for email conformation
        const otp = Math.floor(100000 + Math.random() * 900000); // Generate a 6-digit OTP

        // Send OTP to user's email
        
        const message = `welcome to shopNest, ${name}! thank you for registering with us. Your OTP for email verification is: ${otp}`;

        await sendEmail(email, 'welcome to shopNest', message);

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id),
            
        });
    }
    else{
        res.status(400).json({ message: 'Invalid user data' });
    }

    res.status(201).json({ message: 'User registered successfully', user });
  } catch (error) {
    // res.status(500).json({ message: 'Server error' });
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Server error"
    });
  }
};

// login user
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await bcrypt.compare(password, user.password))) {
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
  getUsers,
};
