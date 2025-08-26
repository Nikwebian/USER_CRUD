const express = require("express"); 
const dotenv = require('dotenv'); 
dotenv.config(); 

const {connectDB} = require("./db/mconnect");
const routeIt = require('./router/routes')
const productRouter = require('./router/productroutes'); 

const app  = express();
//Middleware     
app.use(express.json()); // Parse Json Request 
//Connect Database 
connectDB(); 
app.use(express.static("public")); 
//Defining the Routes 
app.use('/users', routeIt); 
app.use('/product',productRouter); 
const PORT = process.env.PORT ; 
app.get("/", (req, res) => {
  res.send("Backend is live 🚀");
});
app.listen(PORT, ()=>{ console.log(`🚀Server is Running on the Port ${PORT}`)});





