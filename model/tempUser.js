// models/TempUser.js
const mongoose = require("mongoose");
const { resendOTP } = require("../controller/userController");

const tempUserSchema = new mongoose.Schema({
 name: {
        type: String, 
        required: true, 
        default: "The Name field is mandatory"
    }, 
    email:{ 
         type: String, 
         required: true, 
         unique: true,
    }, 
    password:{ 
         type: String, 
         required: true
    },
  otp: String,
  otpExpiry: Date,
  resendCount: { // how many times OTP has been resent
    type: Number, 
    default: 0 
  }, 
  blockedUntil: { 
    type: Date,
     default: null 
    },//Block Time 
  
  createdAt: { 
    type: Date, 
    default: Date.now, 
    expires: 86400 } 
  // Cleanup after 24 hr's automatically . 
});

module.exports = mongoose.model("TempUser", tempUserSchema);


/*************************************************************************************************
UNDERSTANDING THE blockedUntil Story  
1. tempUser.blockedUntil
This checks if the property exists and has a value.
If the user is not blocked, this field might be null or undefined.
Without this check, trying to compare undefined > Date.now() would throw an error.
So the first part ensures:
👉 "Does this user even have a blockedUntil timestamp saved?"
2. tempUser.blockedUntil > Date.now()
If the user has a block timestamp, this part checks if that timestamp is in the future.
Date.now() gives the current time in milliseconds.
If blockedUntil is still ahead of now, it means the block is still active.
If blockedUntil is behind now, the block is expired → user can try again.
So the second part ensures:
👉 "Is the user still blocked right now?"
3. Why they are together
The && ensures both conditions must be true:
if (tempUser.blockedUntil && tempUser.blockedUntil > Date.now())

✅ Case 1: blockedUntil exists AND is in the future → user is blocked.
❌ Case 2: blockedUntil doesn’t exist (undefined) → condition fails.
❌ Case 3: blockedUntil exists but is already expired → condition fails.
Example
// Suppose current time is 2:00 PM
Date.now() = 14:00 (in ms)
// Case 1
tempUser.blockedUntil = 14:30
// -> true && 14:30 > 14:00 = true → BLOCKED
// Case 2
tempUser.blockedUntil = null
// -> false && ... = false → NOT BLOCKED
// Case 3
tempUser.blockedUntil = 13:30
// -> true && 13:30 > 14:00 = false → NOT BLOCKED
*/