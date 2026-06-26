const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper to sign JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, upiId, phone } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.statusCode = 400;
      throw new Error('User already exists');
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      upiId: upiId || '',
      phone: phone || '',
    });

    if (user) {
      res.status(201).json({
        success: true,
        _id: user._id,
        name: user.name,
        email: user.email,
        upiId: user.upiId,
        phone: user.phone,
        token: generateToken(user._id),
      });
    } else {
      res.statusCode = 400;
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check for user email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.statusCode = 401;
      throw new Error('Invalid email or password');
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.statusCode = 401;
      throw new Error('Invalid email or password');
    }

    res.json({
      success: true,
      _id: user._id,
      name: user.name,
      email: user.email,
      upiId: user.upiId,
      phone: user.phone,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      res.statusCode = 404;
      throw new Error('User not found');
    }
    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      res.statusCode = 404;
      throw new Error('User not found');
    }

    user.name = req.body.name || user.name;
    user.upiId = req.body.upiId !== undefined ? req.body.upiId : user.upiId;
    user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;

    // Check if password change is requested
    if (req.body.newPassword) {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword) {
        res.statusCode = 400;
        throw new Error('Current password is required to change password');
      }

      // Fetch user with password select explicitly since password has select: false
      const userWithPassword = await User.findById(req.user.id).select('+password');
      if (!userWithPassword) {
        res.statusCode = 404;
        throw new Error('User not found');
      }

      const isMatch = await userWithPassword.matchPassword(currentPassword);
      if (!isMatch) {
        res.statusCode = 401;
        throw new Error('Invalid current password');
      }

      if (newPassword.length < 6) {
        res.statusCode = 400;
        throw new Error('New password must be at least 6 characters');
      }

      user.password = newPassword;
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      upiId: updatedUser.upiId,
      phone: updatedUser.phone,
      token: generateToken(updatedUser._id),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
};
