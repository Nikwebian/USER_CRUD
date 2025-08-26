const nodemailer = require('nodemailer'); 
// 1. CREATE A TRANSPORTER 
const transporter = nodemailer.createTransport({ 
     service: "gmail", 
     auth: { 
         user: process.env.EMAIL_USER, 
         pass: process.env.EMAIL_PASS
     }
});

//2.  MAILOPTIONS 
const sendVerificationEmail = async (toEmail,otp)=>{
try{ 
const mailOptions = { 
    from: process.env.EMAIL_USER,
    to: toEmail,
    subject: "Verify Your Account",
      html: `
        <h2>Verify Your Account</h2>
        <p>Your OTP is: <b>${otp}</b></p>
        <p>This OTP is valid for 1 minutes.</p>
      `,
    };

await transporter.sendMail(mailOptions); 
return true; 
}
 catch (error) {
    console.error("❌ Error sending email:", error);
    return false;
}
}

module.exports = sendVerificationEmail; 

