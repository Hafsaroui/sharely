// src/routes/authRoutes.js
const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { sendEmail, emailTemplates } = require('../config/mailer');
const db = require('../config/db');

// Debug logging for JWT secrets
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Present' : 'Missing');
console.log('JWT_REFRESH_SECRET:', process.env.JWT_REFRESH_SECRET ? 'Present' : 'Missing');

const router = express.Router();

// Rate limiting configuration
const loginLimiter = rateLimit({
    windowMs: 2 * 60 * 1000, // 2 minutes
    max: 20, // 20 attempts per window
    message: { error: 'Too many login attempts. Please try again after 2 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Password strength validation
const validatePassword = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (password.length < minLength) {
        return { isValid: false, message: 'Password must be at least 8 characters long' };
    }
    if (!hasUpperCase || !hasLowerCase) {
        return { isValid: false, message: 'Password must contain both uppercase and lowercase letters' };
    }
    if (!hasNumbers) {
        return { isValid: false, message: 'Password must contain at least one number' };
    }
    if (!hasSpecialChar) {
        return { isValid: false, message: 'Password must contain at least one special character' };
    }

    return { isValid: true };
};

// Register route
router.post('/register', async (req, res) => {
    const { email, password } = req.body;

    try {
        const existingUser = await User.findByEmail(email);
        if (existingUser) return res.status(400).json({ error: 'Email already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');

        const userId = await User.create(email, hashedPassword, verificationToken);

        const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}&email=${encodeURIComponent(email)}`;
        const emailContent = emailTemplates.verification(verificationLink);

        await sendEmail(
            email,
            emailContent.subject,
            emailContent.html
        );

        res.status(201).json({ 
            message: 'Registration successful! Please check your email to verify your account.',
            email: email
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration error', details: error.message });
    }
});

// Email verification route
router.get('/verify-email/:token', async (req, res) => {
    try {
        const { token } = req.params;
        
        console.log(`[${new Date().toISOString()}] Email verification attempt with token:`, token);

        if (!token || token === 'undefined') {
            console.log(`[${new Date().toISOString()}] Email verification failed: Invalid or missing token`);
            return res.status(400).json({ 
                success: false,
                message: 'Invalid verification token. Please request a new verification email.' 
            });
        }

        const query = `
            SELECT id, email, isverified, verificationtoken, verificationtokenexpires
            FROM users 
            WHERE verificationtoken = $1
        `;
        const result = await db.query(query, [token]);
        const user = result.rows[0];
        
        console.log(`[${new Date().toISOString()}] User found for verification:`, user ? 'Yes' : 'No');
        if (user) {
            console.log(`[${new Date().toISOString()}] User ID: ${user.id}, Email: ${user.email}`);
            console.log(`[${new Date().toISOString()}] Current verification status: ${user.isverified}`);
            console.log(`[${new Date().toISOString()}] Token expiration: ${user.verificationtokenexpires}`);
        }

        if (!user) {
            console.log(`[${new Date().toISOString()}] Email verification failed: Invalid token`);
            return res.status(400).json({ 
                success: false,
                message: 'Invalid verification token. Please request a new verification email.' 
            });
        }

        if (user.isverified) {
            console.log(`[${new Date().toISOString()}] Email verification failed: User already verified`);
            return res.status(400).json({ 
                success: false,
                message: 'Email already verified. You can proceed to login.' 
            });
        }

        if (user.verificationtokenexpires < new Date()) {
            console.log(`[${new Date().toISOString()}] Email verification failed: Token expired`);
            return res.status(400).json({ 
                success: false,
                message: 'Verification token has expired. Please request a new verification email.' 
            });
        }

        const updateQuery = `
            UPDATE users 
            SET isverified = true, 
                verificationtoken = NULL, 
                verificationtokenexpires = NULL 
            WHERE id = $1 
            RETURNING id, email, isverified
        `;
        const updateResult = await db.query(updateQuery, [user.id]);
        console.log(`[${new Date().toISOString()}] Email verification successful for user: ${user.id}`);

        res.json({ 
            success: true,
            message: 'Email verified successfully' 
        });
    } catch (error) {
        console.error(`[${new Date().toISOString()}] Email verification error:`, error);
        res.status(500).json({ 
            success: false,
            message: 'Error verifying email',
            details: error.message 
        });
    }
});

// Resend verification email
router.post('/resend-verification', async (req, res) => {
    const { email } = req.body;

    try {
        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (user.isVerified) {
            return res.status(400).json({ error: 'Email is already verified' });
        }

        const verificationToken = await User.resendVerification(email);
        const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        const emailContent = emailTemplates.resendVerification(verificationLink);

        await sendEmail(
            email,
            emailContent.subject,
            emailContent.html
        );

        res.json({ message: 'Verification email has been resent' });
    } catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({ error: 'Error resending verification email', details: error.message });
    }
});

// Login route with rate limiting
router.post('/login', loginLimiter, async (req, res) => {
    const { email, password, rememberMe } = req.body;
    
    console.log(`[${new Date().toISOString()}] Login attempt for email: ${email}`);
    
    try {
        // Find user by email
        const user = await User.findByEmail(email);
        if (!user) {
            console.log(`[${new Date().toISOString()}] Login failed: User not found for email: ${email}`);
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        console.log(`[${new Date().toISOString()}] User found: ${user.id}`);

        // Check if email is verified
        if (!user.isverified) {
            console.log(`[${new Date().toISOString()}] Login failed: Email not verified for user: ${user.id}`);
            return res.status(403).json({ 
                error: 'Email not verified',
                message: 'Please verify your email before logging in'
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            console.log(`[${new Date().toISOString()}] Login failed: Invalid password for user: ${user.id}`);
            // Log failed attempt
            await User.logFailedAttempt(user.id);
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        console.log(`[${new Date().toISOString()}] Password verified for user: ${user.id}`);

        // Reset failed attempts on successful login
        await User.resetFailedAttempts(user.id);
        console.log(`[${new Date().toISOString()}] Reset failed attempts for user: ${user.id}`);

        // Generate JWT tokens
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: rememberMe ? '7d' : '24h' }
        );

        const refreshToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        console.log(`[${new Date().toISOString()}] Generated tokens for user: ${user.id}`);

        // Set refresh token in HTTP-only cookie
        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        console.log(`[${new Date().toISOString()}] Set refresh token cookie for user: ${user.id}`);

        // Send response with access token and user info
        res.json({ 
            accessToken,
            user: {
                id: user.id,
                email: user.email
            }
        });

        console.log(`[${new Date().toISOString()}] Login successful for user: ${user.id}`);
    } catch (error) {
        console.error(`[${new Date().toISOString()}] Login error:`, error);
        res.status(500).json({ error: 'Login error', details: error.message });
    }
});

// Refresh token route
router.post('/refresh-token', async (req, res) => {
    const refreshToken = req.cookies.refreshToken;
    
    if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token not found' });
    }

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        const accessToken = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ accessToken });
    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(401).json({ error: 'Invalid refresh token' });
    }
});

// Logout route
router.post('/logout', (req, res) => {
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully' });
});

// Verify status route
router.get('/verify-status', async (req, res) => {
    const { email } = req.query;
    
    if (!email) {
        return res.status(400).json({ error: 'Email is required' });
    }

    try {
        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ isVerified: user.isverified });
    } catch (error) {
        console.error('Status check error:', error);
        res.status(500).json({ error: 'Error checking verification status' });
    }
});

module.exports = router;
