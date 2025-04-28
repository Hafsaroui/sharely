// src/models/User.js
const db = require('../config/db');
const crypto = require('crypto');

module.exports = {
    findByEmail: async (email) => {
        try {
            console.log('Finding user by email:', email);
            const query = `
                SELECT id, email, password, isverified, verificationtoken, 
                       verificationtokenexpires, failedattempts, lastfailedattempt
                FROM users 
                WHERE email = $1
            `;
            const result = await db.query(query, [email]);
            console.log('Database query result:', result.rows[0] ? 'User found' : 'No user found');
            if (result.rows[0]) {
                console.log('User verification status from DB:', result.rows[0].isverified);
            }
            return result.rows[0];
        } catch (error) {
            console.error('Error in findByEmail:', error);
            throw error;
        }
    },

    findById: async (id) => {
        try {
            const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
            return rows[0];
        } catch (error) {
            console.error('Error in findById:', error);
            throw error;
        }
    },

    findByToken: async (token) => {
        try {
            const { rows } = await db.query('SELECT * FROM users WHERE verificationtoken = $1', [token]);
            return rows[0];
        } catch (error) {
            console.error('Error in findByToken:', error);
            throw error;
        }
    },

    create: async (email, hashedPassword, verificationToken) => {
        try {
            const { rows } = await db.query(
                'INSERT INTO users (email, password, verificationtoken, isverified, verificationtokenexpires, failedattempts, lastfailedattempt) VALUES ($1, $2, $3, FALSE, NOW() + INTERVAL \'24 hours\', 0, NULL) RETURNING id',
                [email, hashedPassword, verificationToken]
            );
            return rows[0].id;
        } catch (error) {
            console.error('Error in create:', error);
            throw error;
        }
    },

    verifyEmail: async (userId) => {
        try {
            await db.query(
                'UPDATE users SET isverified = TRUE, verificationtoken = NULL, verificationtokenexpires = NULL WHERE id = $1',
                [userId]
            );
        } catch (error) {
            console.error('Error in verifyEmail:', error);
            throw error;
        }
    },

    isTokenExpired: async (token) => {
        try {
            const { rows } = await db.query(
                'SELECT verificationtokenexpires FROM users WHERE verificationtoken = $1',
                [token]
            );
            if (!rows[0]) return true;
            return new Date(rows[0].verificationtokenexpires) < new Date();
        } catch (error) {
            console.error('Error in isTokenExpired:', error);
            throw error;
        }
    },

    resendVerification: async (email) => {
        try {
            const verificationToken = crypto.randomBytes(32).toString('hex');
            await db.query(
                'UPDATE users SET verificationtoken = $1, verificationtokenexpires = NOW() + INTERVAL \'24 hours\' WHERE email = $2',
                [verificationToken, email]
            );
            return verificationToken;
        } catch (error) {
            console.error('Error in resendVerification:', error);
            throw error;
        }
    },

    logFailedAttempt: async (userId) => {
        try {
            await db.query(
                'UPDATE users SET failedattempts = failedattempts + 1, lastfailedattempt = NOW() WHERE id = $1',
                [userId]
            );
        } catch (error) {
            console.error('Error in logFailedAttempt:', error);
            throw error;
        }
    },

    resetFailedAttempts: async (userId) => {
        try {
            await db.query(
                'UPDATE users SET failedattempts = 0, lastfailedattempt = NULL WHERE id = $1',
                [userId]
            );
        } catch (error) {
            console.error('Error in resetFailedAttempts:', error);
            throw error;
        }
    },

    isAccountLocked: async (userId) => {
        try {
            const { rows } = await db.query(
                'SELECT failedattempts, lastfailedattempt FROM users WHERE id = $1',
                [userId]
            );
            
            if (!rows[0]) return false;
            
            const { failedattempts, lastfailedattempt } = rows[0];
            const maxAttempts = 5;
            const lockoutDuration = 15 * 60 * 1000; // 15 minutes in milliseconds
            
            if (failedattempts >= maxAttempts && lastfailedattempt) {
                const lockoutEnd = new Date(lastfailedattempt).getTime() + lockoutDuration;
                return Date.now() < lockoutEnd;
            }
            
            return false;
        } catch (error) {
            console.error('Error in isAccountLocked:', error);
            throw error;
        }
    }
};
