const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class OrderProduct extends Model {}

OrderProduct.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'OrderProduct',
    tableName: 'order_products',
    timestamps: true
  }
);

module.exports = OrderProduct;


