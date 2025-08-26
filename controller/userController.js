const User = require('../model/userModel'); 
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken');
const BlackListedToken = require('../model/blacklisted_token_model'); 
const sendVerificationEmail = require('../Services/email.service'); 
const {generateOTP} = require('../utils/generateOTP'); 
const TempUser = require('../model/tempUser'); 

// SIGNUP 
exports.signup = async (req,res)=> { 
     try{
        const {name, email,password} = req.body; 
        // Client Error Handling Known Errors 
        if(!name || !email || !password){ 
        return res.status(400).json({message: "Name, Email and Password are Required"}); 
        }
        // Check Existing User 
     const userExists =  await User.findOne({email}); 
     if(userExists)
     { 
         return res.status(409).json({message:"User ALready Exists"}) ; // Conflict (Here Duplicate email occoured during the Signup)
     }
      // Also check if already exists in Temp collection
    const tempExists = await TempUser.findOne({ email });
    if (tempExists) {
        if(tempExists.blockedUntil && tempExists.blockedUntil  > Date.now()){ 
             return res.status(403).json({ 
message: `Account Temporarily Blocked. Try Again After ${tempExists.blockedUntil.toLocaleString()}`
             });
        }
      return res.status(409).json({ message: "OTP already sent. Please verify or wait for expiry." });
    }
// ************************************************************************************************************
     // IF THE USER DOES NOT EXIST THEN JUST DO HASH THE PASSWORD 
     // Hash Password 
     const salt = 10; // providing the Salt value for the Security Purpose such that it is more secure. 
     // If 2 person enters the Same Password so there Hash Should be different that is why we have using the Salt ok. 
    
     const hashedPassword = await bcrypt.hash(password,salt); 
    
    // ************************************************************************************************************
//Create User 
//// THE DATA SHOULD BE SAVED IN THE TEMP DB AND THEN ONCE THE USER IS VERIFIED. THEN ONCE USER GET VERIFIED USER WILL HAVE TO SAVE IN THE ACTUAL DATABASE . 
// THERE SHOULD BE A COUNT THAT THE DATA THE RESEND OF OTP SHOULD NOT BE MORE THAN 3 TIME IF YES THEN BLOCK USER FOR 24 HOUR'S 

     const otp = generateOTP(); //Generating 6 Digit OTP  
     const otpExpiry = Date.now() + 1*60*1000 // 1 minutes .
    // Save User to the Temporary Collection 
    const tempUser = new TempUser({ 
         name, 
         email,
         password: hashedPassword, 
         otp, 
         otpExpiry 
    })
     await tempUser.save(); 

// Now Send the OTP to User's Email 
const emailSent = await sendVerificationEmail(email, otp);
if (!emailSent) {
     return res.status(500).json({ message: "Failed to send verification email" });
}

  res.status(201).json({message: "OTP sent to your email . Please verify to complete the registration"}); 
}


catch(err)
     { 
    res.status(500).json({ message: err.message });
     }
}
//OTP VERIFICATION ROUTE 
exports.verifyOTP = async (req, res)=>{ 
     try{ 
         const {email, otp}  = req.body; 
         if(!email || !otp)
         { 
             return res.status(400).json({message: "Email and OTP are Required"}); 
         }
         const tempUser = await TempUser.findOne({email}); 
         if(!tempUser)
        { 
             return res.status(404).json({message: "Email Not Found"}); 
        }
        //Check the Block Status 
        if (tempUser.blockedUntil && tempUser.blockedUntil > Date.now()) {
      return res.status(403).json({
        message: `Too many attempts. Please try again after ${tempUser.blockedUntil.toLocaleString()}`
      });
    }
    // 403: Forbidden ->Authenticated, but not allowed to access (e.g., blocked or restricted
    if(tempUser.otp !== otp)
        { 
            return res.status(400).json({message: "Invalid OTP"}); 
        }
        if(tempUser.otpExpiry < new Date())// Yaha Otp Expiration time current time se jyada hona chahiye. then only that is Possible. 
        { 
             return res.status(400).json({message:"OTP Expired Please Request A New One"}); 
        }
        // tempUser.isVerified = true; 
    //  Create real user
    const newUser = new User({
      name: tempUser.name,
      email: tempUser.email,
      password: tempUser.password, // already hashed
      isVerified: true
    });
    await newUser.save(); 
    
    // delete temp record once verified
    await TempUser.deleteOne({ email });

            res.status(200).json({message: "User Verified Successfully You can Now Login !"}); 
     }
     catch(err)
     { 
         res.status(500).json({message: err.message}); 
     }
}; 

// Resend OTP Route . 
exports.resendOTP = async (req,res)=>{ 
   try{ 
     const {email} = req.body; 
     if(!email)    
     { 
       return res.status(400).json({message: "Email is Required"}); 
     }
     const tempUser = await TempUser.findOne({email}); 
     if(!tempUser)
     { 
         return res.status(404).json({message: "User Not Found"}); 
     }
       // Already verified? Then they are in User collection
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already verified" });
    }
    // Check Block Status 
    if (tempUser.blockedUntil && tempUser.blockedUntil > Date.now()) {
      return res.status(403).json({
        message: `Too many resend attempts. Try again after ${tempUser.blockedUntil.toLocaleString()}`
      });
    }

     // If resendCount >= 3, block for 24h
    if (tempUser.resendCount >= 3) {
      tempUser.blockedUntil = Date.now() + 24 * 60 * 60 * 1000; // block 24h
      tempUser.resendCount = 0; // reset after block
      await tempUser.save();
    //   await TempUser.deleteOne({ email });
      return res.status(429).json({ message: "Resend limit reached. Try again after 24 hours." });
    }

     // 429 : TOO Many  Requests   
    //  This is specifically used for rate limiting.
     //GENERATE NEW OTP 
     const otp = generateOTP(); 
     tempUser.otp = otp; 
     tempUser.otpExpiry = Date.now() + 1*60*1000; 
     tempUser.resendCount += 1; 
     await tempUser.save(); 
     // Send email again
    const emailSent = await sendVerificationEmail(email, otp);
    if (!emailSent) {
      return res.status(500).json({ message: "Failed to resend verification email" });
    }
    
    res.status(200).json({ message: "New OTP sent to your email" });
   }
   catch(err)
   { 
     res.status(500).json({message:err.message}); 
   }
}
// LOGIN 
//eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4YTg1ODAxMzFlNzE2MzYxOWFkNGJiMiIsImlhdCI6MTc1NTg2NDE2MywiZXhwIjoxNzU1ODY3NzYzfQ.mQZyB0zgPSN3qS2fxLPunsrqeejQ_Umhw6Ly72HUKjk
exports.login = async (req,res)=>{ 
    try{ 
         const {email,password} = req.body; 
    //Find User 
    const user = await User.findOne({email}); 
    if(!user)
    { 
     return     res.status(404).json({message:"User Not Found"}); 
     // we can give 400 also that the Invalid Credentials. 
    }
   // IF USER EXIST THAN WE CAN COMPARE IT THROUGH THE HASHED PASSWORD . 
   const  isMatch = await bcrypt.compare(password, user.password); 
   if(!isMatch){ 
     return res.status(401).json({message:"Invalid Credentials"}); 
   }

// NOW WE WILL GENERATE THE TOKEN 
const token = await jwt.sign({id: user._id, email: user.email}, process.env.JWT_SECRET,{ expiresIn:"1h"} ); 
res.status(200).json({message: "Login Successful",token}); 
    }
    catch(err)
     { 
        console.error("Login Error:", err); 
        return res.status(500).json({message: "Internal Server Error",error: err.message}); 
     }
}


3.//READ ALL USER  | GET ALL USERS 
exports.getUsers = async (req,res)=>{ 
     try{ 
         const users = await User.find().select("-password"); // Hide the Password 
         res.json(users); 
     }
     catch(err)
     { 
         res.status(500).json({error: err.message}); 
     }
};
//4. READ A  SINGLE USER BY ID 
exports.getUserById = async (req, res)=> { 
   try{ 
    const user = await User.findById(req.user.id).select("-password");
 if(!user)
     { 
         res.status(404).json({error: "User not Found"}); 
     }  
     else 
     { 
         res.json(user); 
     }
   }  
   catch(err)
   { 
     res.status(500).json({error: "Invalid ID"}); 
   }
}; 

//5. UPDATE USER 
exports.updateUser = async (req, res)=>{ 
     try{ 
        const {name,email, password} = req.body; 
        let updateData = {name, email}; 
    // If user wants to update password, hash it first
    if(password)
    { 
         const salt = 10; 
         const hashedPassword = await bcrypt.hash(password,salt); 
         updateData.password = hashedPassword ;
    }


    
     const updateUser = await User.findByIdAndUpdate(req.user.id, updateData, {new: true}); 
     if(!updateUser)
        res.status(404).json({error: "USER NOT FOUND"}); 
    res.json(updateUser); 
     }
     catch(err)
     { 
         res.status(500).json({error : err.message}); 
     }
}
//DELETE USER 
exports.deleteUser = async (req, res)=>{ 
     try{ 
        const userId = req.user.id; // Coming from token 
        if(!userId)
        { 
        return res.status(401).json({message: "Unauthorized- User ID is missing in token"})
        }
         const deleteUser = await User.findByIdAndDelete(userId); //Ye id meko req.user.id se mil rahi he. 
// jo  ki mene decoded se nikali thi or decoded me token verify hua tha to usme sari values he jo token sign karte time thi. 
// to sign karte time payload me mene id: user._id set kari thi to vo id yaha access ho rahi he.

         if(!deleteUser) // 401: Unauthorized user hence userID missing in the Token
          {return   res.status(404).json({message: "User Not Found"}); }
        return    res.status(200).json({message: "User Deleted Successfully"}); 
     }
     catch(err)
     { 
        console.error(err); 
        return  res.status(500).json({message:"Internal Server Error"}); 
     }
}; 

// SIGNOUT USER 
exports.logout = async (req, res)=> { 
 try{ 
     const header = req.headers["authorization"];  
     if(!header) 
     { 
         res.status(400).json({message: "No Token Provided"}); 
     }
     const token = header.split(" ")[1]; 
     // Decode token just to get the Expiry. 
     const decoded = jwt.decode(token); // jwt.decode() → just decode the token payload (it also shows iat and exp time ok) without verifying
     // Store token in blacklist DB
      const blacklisted = new BlackListedToken({
      token,
      expiresAt: new Date(decoded.exp*1000), // JWT EXPIRY TIME  in milliseconds.
//👉 What it does:
// You are creating a new record for a blacklisted token in your database.
// token → stores the raw JWT string.
// decoded.exp * 1000 → converts JWT expiry (in seconds) to milliseconds (since JavaScript Date uses ms).
// expiresAt: new Date(...) → saves the time when this token will expire.
// Example: if token’s exp = 1725012345, t012345*1000) will givhen new Date(1725e an exact timestamp like "2025-09-01T10:23:45.000Z".
 }) ; 
 await blacklisted.save(); 
//👉 What it does:
//Saves the blacklisted token record into your MongoDB.
//Later, whenever a request comes with a token, you can check in DB whether that token exists in the blacklist. If it exists → reject the request (signout done ✅).
 return res.status(200).json({message:"Successfully Loogged Out"}); 
 }
 catch(err)
 { 
     res.status(500).json({message: "Error Signing Out",error: err.message}); 
 }
}; 

// UPDATE THE PROFILE PICTURE OF USER. 
exports.updateProfile = async (req,res)=>{ 
     try{
    const user = await User.findById(req.user.id); 
    if(!user)
    { 
        return res.status(404).json({message: "User Not Found"}); 
    }
    console.log(req.file); 
     user.profile.image = req.file.filename??user.profile.image;//ULTRAXPERT 
    //Here the user.profile means the user we have and the profile is the name which we have set onto the userModel 
    //.image means it is nesting .image as well so image is the another object inside that . 
    //req.file [iska matlab jo POSTMAN ME HAMNE BODY REQUEST ME Text and File me se File set kari he uske andar jo url ayega that is filename]
    //[if vo user profile image update he nahi karta then vo ?? user.profile.image means jo purani image thi vahi set ho jaye.] 
     user.profile.address = req.body.address??user.profile.address; 
     //Same user model ke andar profile set kara he or profile ke andar address hence it is nested. So Profile ke andar address jo he vo yaha set kar denge. 
     // body means text format me he that is why direct body. 
     user.name = req.body.name??user.name;//here we are updating the image of the Particular Data. Such that it is taking from userSchema only.. 
    user.save(); 
    return res.status(200).json({message: "Profile Updated"}); 
}
catch(err)
{
     console.log(err); 
     return res.status(500).json({message: "Internal Server Error"}); 
}
}

// exports.multiplePhotoUpload = async (req,res)=>{ 
//      try{ 
//         const user = await findById(req.user.id) ; 
//         if(!user)
//         { 
//              return res.status(404).json({message: "User not Found"}); 
//         }
//         user.photos = req.file.filename??user.photos; 
//         user.save(); 
//         return res.status(200).json({message:"Photos Uploaded"});
//      }

//      catch(err)
//     { 
//               console.error(err); 
//             return res.status(500).json({message: "Internal Server Error"}); 
//     }
// }

