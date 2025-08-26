const Product = require('../model/productModel'); 

exports.createProduct =  async (request,response)=>{ 
    try{
const {title, description, price, discountPercentage, stock, warrantyInformation, shippingInformation, availabilityStatus} = request.body; 

 // ✅ Simple validation
    if (!title || !price) {
      return res.status(400).json({
        success: false,
        message: "Title and Price are required"
      });
    }


// CREATE NEW PRODUCT DOCUMENT. 
const newProduct = new Product({ 
    title, 
    description, 
    price, 
    discountPercentage, 
    stock, 
    warrantyInformation, 
    shippingInformation, 
    availabilityStatus 
})
// SAVE TO DATABASE 
const saveProduct = await newProduct.save(); 
response.status(201).json({success: true, message: "Product Created Successfully",product:saveProduct}); 
}
catch(err)
{ 
     response.status(500).json({success:false, message:"Error Creating Product", error:err.message}); 
}
}


// THINKING APPROACH FOR CREATING THE PRODUCT. 
// List the Operations Needed (CRUD + Extra)
// For most product-based systems, you’ll usually need:
// Create Product → Add a new product to the DB.
// Get Products → Fetch all products with pagination/filters.
// Get Product by ID → Fetch details of a single product.
// Update Product → Update fields like price, stock, etc
// Delete Product → Remove a product (soft delete or hard delete).
// Extra: Search, category filter, stock validation, discount calculation, etc
// Validation & Business Rules
// Check required fields before saving.
// Ensure price > 0, stock >= 0.
// Prevent duplicate product names if that’s a rule.
// Add checks for relationships (e.g., if category exists before assigning).
// Error Handling
// If product not found → return 404.
// If validation fails → return 400.
// If DB issue → return 500.
// Security Considerations
// Who can create products? (Admin only).
// Who can update/delete? (Admin/Manager).
// Can normal users just view/search? (Yes).
// Scalability & Extra Features
// Should support pagination for product listing.
// Should allow sorting (by price, newest, popularity).
// Should allow filters (category, price range, availability).
// Maybe image upload integration (Cloudinary, S3).
// 📌 So the thought process is basically:
// 👉 Start with schema → identify CRUD needs → think about input/output → add validations → handle errors → secure endpoints → scale with filters/pagination.