const express = require('express'); 
const {createProduct} = require('../controller/productController'); 

const productRouter = express.Router(); 

productRouter.post('/create',createProduct); 

module.exports = productRouter; 

