//made by youssef
require('dotenv').config();
const nodemailer = require('nodemailer');

// Create Ethereal Email account for testing
const createTestAccount = async () => {
  try {
    // Generate test SMTP service account from Ethereal
    const testAccount = await nodemailer.createTestAccount();
    console.log('Ethereal Email account created:');
    console.log('Email:', testAccount.user);
    console.log('Password:', testAccount.pass);
    
    // Create reusable transporter object using the default SMTP transport
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    
    return transporter;
  } catch (error) {
    console.error('Error creating Ethereal account:', error);
    throw error;
  }
};

// Initialize transporter
let transporter;

// Email sending function using Ethereal Email
const sendEmail = async (to, subject, html) => {
  try {
    // Create transporter if it doesn't exist
    if (!transporter) {
      transporter = await createTestAccount();
    }
    
    console.log('Sending email to:', to);
    
    const mailOptions = {
      from: '"Sharely" <noreply@Sharely.com>',
      to,
      subject,
      html
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

// Email templates
const emailTemplates = {
  verification: (verificationLink) => ({
    subject: 'Verify your email address',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container {
              font-family: Arial, sans-serif;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background-color: #007bff;
              color: white;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
            }
            .footer {
              margin-top: 30px;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Welcome to Our Platform!</h1>
            <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
            <a href="${verificationLink}" class="button">Verify Email Address</a>
            <p>This link will expire in 24 hours.</p>
            <p>If you didn't request this verification, please ignore this email.</p>
            <div class="footer">
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }),
  
  resendVerification: (verificationLink) => ({
    subject: 'New verification email',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container {
              font-family: Arial, sans-serif;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background-color: #007bff;
              color: white;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
            }
            .footer {
              margin-top: 30px;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>New Verification Email</h1>
            <p>You requested a new verification email. Please click the button below to verify your email address:</p>
            <a href="${verificationLink}" class="button">Verify Email Address</a>
            <p>This link will expire in 24 hours.</p>
            <p>If you didn't request this verification, please ignore this email.</p>
            <div class="footer">
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `
  })
};

module.exports = {
  sendEmail,
  emailTemplates
};

