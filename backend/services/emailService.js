const nodemailer = require('nodemailer');

// Create transporter using Gmail SMTP
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || 'your-email@gmail.com',
      pass: process.env.EMAIL_PASSWORD || 'your-app-password'
    }
  });
};

// Send welcome email with temporary password
const sendWelcomeEmail = async (userEmail, userName, tempPassword, accountType) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: userEmail,
      subject: '🎉 Welcome to VeriTrust Bank - Your Account is Ready!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to VeriTrust Bank</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f8f9fa;
            }
            .container {
              background-color: #ffffff;
              border-radius: 10px;
              padding: 30px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .logo {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 15px 25px;
              border-radius: 8px;
              display: inline-block;
              font-size: 24px;
              font-weight: bold;
            }
            .welcome-text {
              font-size: 18px;
              color: #2c3e50;
              margin-bottom: 20px;
            }
            .account-details {
              background-color: #f8f9fa;
              border-left: 4px solid #667eea;
              padding: 20px;
              margin: 20px 0;
              border-radius: 5px;
            }
            .temp-password {
              background-color: #fff3cd;
              border: 1px solid #ffeaa7;
              border-radius: 5px;
              padding: 15px;
              margin: 20px 0;
              text-align: center;
            }
            .temp-password strong {
              color: #856404;
              font-size: 18px;
              letter-spacing: 2px;
            }
            .security-notice {
              background-color: #d4edda;
              border: 1px solid #c3e6cb;
              border-radius: 5px;
              padding: 15px;
              margin: 20px 0;
            }
            .next-steps {
              background-color: #e3f2fd;
              border: 1px solid #bbdefb;
              border-radius: 5px;
              padding: 20px;
              margin: 20px 0;
            }
            .next-steps h3 {
              color: #1976d2;
              margin-top: 0;
            }
            .next-steps ol {
              margin: 10px 0;
              padding-left: 20px;
            }
            .next-steps li {
              margin: 8px 0;
            }
            .cta-button {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              font-weight: bold;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              color: #666;
              font-size: 14px;
            }
            .highlight {
              color: #667eea;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">🏦 VeriTrust Bank</div>
            </div>
            
            <div class="welcome-text">
              <h2>Welcome to VeriTrust Bank, ${userName}! 🎉</h2>
              <p>Your <span class="highlight">${accountType}</span> account has been successfully created and is ready to use.</p>
            </div>
            
            <div class="account-details">
              <h3>📋 Account Details</h3>
              <p><strong>Account Type:</strong> ${accountType.charAt(0).toUpperCase() + accountType.slice(1)}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Status:</strong> <span style="color: #28a745;">✅ Active</span></p>
            </div>
            
            <div class="temp-password">
              <h3>🔐 Your Temporary Password</h3>
              <p>For your security, please use this temporary password to log in:</p>
              <strong>${tempPassword}</strong>
              <p style="font-size: 12px; margin-top: 10px; color: #666;">
                ⚠️ This password is valid for 24 hours only
              </p>
            </div>
            
            <div class="security-notice">
              <h3>🛡️ Security Notice</h3>
              <p>For your account security, please change your password immediately after your first login. 
              This temporary password is only valid for 24 hours from account creation.</p>
            </div>
            
            <div class="next-steps">
              <h3>🚀 Next Steps</h3>
              <ol>
                <li><strong>Login to your account</strong> using your email and the temporary password above</li>
                <li><strong>Complete your KYC verification</strong> to unlock all account features</li>
                <li><strong>Change your password</strong> to a secure, memorable password</li>
                <li><strong>Upload required documents</strong> for account verification</li>
                <li><strong>Start banking</strong> with our digital-first approach!</li>
              </ol>
            </div>
            
            <div style="text-align: center;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="cta-button">
                🚀 Login to Your Account
              </a>
            </div>
            
            <div class="footer">
              <p><strong>VeriTrust Bank</strong> - Your Trusted Digital Banking Partner</p>
              <p>📍 No minimum balance required • 💳 Zero hidden fees • 🔒 Bank-grade security</p>
              <p style="font-size: 12px; color: #999;">
                This email was sent to ${userEmail}. If you didn't create this account, please contact our support team immediately.
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Send password reset email
const sendPasswordResetEmail = async (userEmail, userName, resetToken) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: userEmail,
      subject: '🔐 Password Reset Request - VeriTrust Bank',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset - VeriTrust Bank</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f8f9fa;
            }
            .container {
              background-color: #ffffff;
              border-radius: 10px;
              padding: 30px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .logo {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 15px 25px;
              border-radius: 8px;
              display: inline-block;
              font-size: 24px;
              font-weight: bold;
            }
            .reset-button {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              font-weight: bold;
              margin: 20px 0;
            }
            .security-notice {
              background-color: #fff3cd;
              border: 1px solid #ffeaa7;
              border-radius: 5px;
              padding: 15px;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">🏦 VeriTrust Bank</div>
            </div>
            
            <h2>Hello ${userName},</h2>
            <p>We received a request to reset your password for your VeriTrust Bank account.</p>
            
            <div style="text-align: center;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}" class="reset-button">
                🔐 Reset Your Password
              </a>
            </div>
            
            <div class="security-notice">
              <h3>🛡️ Security Notice</h3>
              <p>If you didn't request this password reset, please ignore this email. 
              This link will expire in 1 hour for your security.</p>
            </div>
            
            <div class="footer">
              <p><strong>VeriTrust Bank</strong> - Your Trusted Digital Banking Partner</p>
              <p style="font-size: 12px; color: #999;">
                This email was sent to ${userEmail}. If you have any questions, please contact our support team.
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail
}; 