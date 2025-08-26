const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  discountPercentage: {type:Number},
  stock: Number,
  warrantyInformation: String,
  shippingInformation: String,
  availabilityStatus: String
});

module.exports = mongoose.model('Product', productSchema);
