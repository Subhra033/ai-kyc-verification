# 📧 Email Setup Guide for VeriTrust Bank

## 🎯 **Free Email Configuration Options**

### **Option 1: Gmail SMTP (Recommended - Completely Free)**

#### **Step 1: Enable 2-Factor Authentication**
1. Go to your Google Account settings
2. Navigate to Security
3. Enable 2-Step Verification

#### **Step 2: Generate App Password**
1. Go to Google Account settings
2. Navigate to Security → 2-Step Verification
3. Click on "App passwords"
4. Generate a new app password for "Mail"
5. Copy the 16-character password

#### **Step 3: Configure Environment Variables**
Create or update your `.env` file in the backend directory:

```env
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-character-app-password
FRONTEND_URL=http://localhost:3000
```

### **Option 2: SendGrid (Free Tier: 100 emails/day)**

#### **Step 1: Create SendGrid Account**
1. Sign up at [sendgrid.com](https://sendgrid.com)
2. Verify your email address
3. Create an API key

#### **Step 2: Configure Environment Variables**
```env
EMAIL_SERVICE=sendgrid
SENDGRID_API_KEY=your-sendgrid-api-key
EMAIL_FROM=your-verified-email@yourdomain.com
FRONTEND_URL=http://localhost:3000
```

### **Option 3: Mailgun (Free Tier: 5,000 emails/month)**

#### **Step 1: Create Mailgun Account**
1. Sign up at [mailgun.com](https://mailgun.com)
2. Verify your domain or use sandbox domain
3. Get your API key

#### **Step 2: Configure Environment Variables**
```env
EMAIL_SERVICE=mailgun
MAILGUN_API_KEY=your-mailgun-api-key
MAILGUN_DOMAIN=your-domain.com
EMAIL_FROM=noreply@your-domain.com
FRONTEND_URL=http://localhost:3000
```

## 🔧 **Testing Email Functionality**

### **Test Account Creation**
1. Start your development server: `npm run dev`
2. Go to the VeriTrust Bank landing page
3. Create a new account with a valid email address
4. Check your email for the welcome message

### **Email Features Included**
- ✅ **Welcome Email** with temporary password
- ✅ **Professional HTML Template** with VeriTrust Bank branding
- ✅ **Account Details** and next steps
- ✅ **Security Notices** and instructions
- ✅ **Password Reset** functionality (ready to implement)
- ✅ **Responsive Design** for mobile devices

## 📧 **Email Templates**

### **Welcome Email Includes:**
- 🎉 Welcome message with user's name
- 📋 Account details (type, email, status)
- 🔐 Temporary password (highlighted)
- 🛡️ Security notices
- 🚀 Next steps guide
- 📱 Login button
- 🏦 VeriTrust Bank branding

### **Password Reset Email Includes:**
- 🔐 Password reset request
- 🛡️ Security notices
- 📱 Reset button
- ⏰ Expiration warning

## 🚀 **Production Deployment**

### **For Production, Update:**
```env
FRONTEND_URL=https://your-domain.com
EMAIL_USER=your-production-email@gmail.com
EMAIL_PASSWORD=your-production-app-password
NODE_ENV=production
```

### **Security Best Practices:**
- ✅ Use environment variables for sensitive data
- ✅ Enable 2FA on email accounts
- ✅ Use app passwords instead of regular passwords
- ✅ Monitor email delivery rates
- ✅ Set up email authentication (SPF, DKIM, DMARC)

## 🔍 **Troubleshooting**

### **Common Issues:**

#### **"Invalid login" Error**
- Check your email and app password
- Ensure 2FA is enabled
- Verify app password is correct

#### **"Email not sending"**
- Check internet connection
- Verify email credentials
- Check spam folder
- Review email service limits

#### **"Authentication failed"**
- Ensure app password is 16 characters
- Check if 2FA is properly enabled
- Try regenerating app password

## 📞 **Support**

If you encounter issues:
1. Check the console logs for error messages
2. Verify your email configuration
3. Test with a different email service
4. Contact support with error details

---

**🎉 You're all set! Your VeriTrust Bank application now sends professional welcome emails with temporary passwords!** 