const { sequelize } = require('../config/database');
const { Sequelize } = require('sequelize');

// Import models
const User = require('./user');
const Category = require('./category');
const Product = require('./product');
const Order = require('./order');
const OrderProduct = require('./orderProduct');

// Associations
function applyAssociations() {
  // User 1..n Order
  User.hasMany(Order, { foreignKey: 'userId' });
  Order.belongsTo(User, { foreignKey: 'userId' });

  // Category 1..n Product
  Category.hasMany(Product, { foreignKey: 'categoryId' });
  Product.belongsTo(Category, { foreignKey: 'categoryId' });

  // Order n..m Product through OrderProduct
  Order.belongsToMany(Product, { through: OrderProduct, foreignKey: 'orderId' });
  Product.belongsToMany(Order, { through: OrderProduct, foreignKey: 'productId' });

  // Direct relations to join table for rich access
  Order.hasMany(OrderProduct, { foreignKey: 'orderId' });
  Product.hasMany(OrderProduct, { foreignKey: 'productId' });
  OrderProduct.belongsTo(Order, { foreignKey: 'orderId' });
  OrderProduct.belongsTo(Product, { foreignKey: 'productId' });
}

applyAssociations();

module.exports = {
  sequelize,
  Sequelize,
  models: {
    User,
    Category,
    Product,
    Order,
    OrderProduct
  }
};


