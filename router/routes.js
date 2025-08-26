const  express = require("express"); 
const  {body} = require('express-validator'); 
const {signup, login, getUsers, getUserById, updateUser, deleteUser,verifyOTP, logout ,updateProfile, resendOTP, multiplePhotoUpload} = require("../controller/userController");
const  routeIt = express.Router();
const multer = require('multer'); 
const upload = multer({dest: 'public/photos'}); 
const   auth  = require('../Middleware/authMiddleware'); 
// Auth Routes
routeIt.post('/signup',
    body("name","name is required").notEmpty(),
    body("name","Only Alphabet's are allowed").matches(/^[A-Za-z\s]+$/), 
    body("email","Email is Required").notEmpty(), 
    body("email", "Email Should be a Valid Email").isEmail(), 
    body("password","Password is Required").notEmpty(), 
    body("password","Password Should Contain minimum 8 Character").isLength({min:8, max:12}), 
    signup); // Create a  User 

// VERIFY THE OTP 
routeIt.post('/verify-otp', verifyOTP);
// RESEND THE OTP 
routeIt.post('/resend-otp',resendOTP); 


routeIt.post('/login',
     body("email","Email is Required").notEmpty(), 
    body("email", "Email Should be a Valid Email").isEmail(), 
    body("password","Password is Required").notEmpty(), 
    body("password","Password Should Contain minimum 8 Character").isLength({min:8, max:12}), 
    login); //get All user 

// CRUD ROUTES PROTECTED 
routeIt.post('/logout',auth,logout); // Logout the User. 
routeIt.get('/',auth,getUsers); // get all the Users 
routeIt.get('/user', auth, getUserById); // Get a Single User 
routeIt.put('/',auth,updateUser);  // to Update 
routeIt.delete('/delete',auth,deleteUser); // Delete User  
routeIt.patch('/update_profile',auth,upload.single('image'),updateProfile);//Update Profile 
// routeIt.patch('/updatePhotos',auth,upload.array('photos',12),multiplePhotoUpload); //Upload Multiple Photos 

module.exports  = routeIt; 