const mongoose = require("mongoose"); 

const userSchema = new mongoose.Schema({ 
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
    profile: { 
        image: String, 
        address: String
    },
    photos: [{
        type: String
    }], 
    otp : String, 
    otpExpiry: Date, 
    isVerified:{ // user verification status
         type: Boolean , 
         default: false
    }
}, 
{timestamps: true}
); 
const  User = mongoose.model("User", userSchema); 
module.exports  = User ;  






