const jwt = require('jsonwebtoken'); 
//Middleware 
const BlackListedToken = require("../model/blacklisted_token_model"); 
const auth = async (req,res,next)=> { 
    console.log("Token"); 
     
    const header = req.headers["authorization"]; 
    if(!header)
    { 
        return res.status(401).json({message: "Token is Missing"}); 
    }

   const token = header.split(" ")[1];
     if(!token)
        { 
             res.status(401).json({message: "Access Denied . No Token Provided"}); 
        }
        console.log("HEy I Got the Token "); 
     // Check if token is blacklisted
    const blacklisted = await BlackListedToken.findOne({ token });
    if (blacklisted) {
      return res.status(401).json({ message: "Token is invalid. Please login again." });
    }
try{ 
     const decoded = jwt.verify(token, process.env.JWT_SECRET); // Decoded contains everything whatever originially  stored inside the payload 
     // at the time of Signing. 
     req.user = decoded;
//Why Assign req.user = decoded: 
// If we dont attach decoded to req ,then our routes wont't know anything about the logged-in User. 
//SO by assigning the req.user = decoded we are making user info available to all routes that come after the Middleware 

    next();
}

//eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4YTg1ZWVjYjQ5ZDA0MjE2MDg5ODYwMyIsImlhdCI6MTc1NTg2NTI4NSwiZXhwIjoxNzU1ODY4ODg1fQ.5fM-fviYO-1evhDvHNBX5_saIuWAiCzaxxS9KySfgn8
catch(err)
{ 
     res.status(401).json({message: "Invalid Token"}); 
}
}
module.exports =  auth ;

