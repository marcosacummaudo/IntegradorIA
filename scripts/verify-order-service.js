const { sequelize, models } = require('../models');
const userService = require('../services/userService');
const productService = require('../services/productService');
const orderService = require('../services/orderService');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    const { Category } = models;

    // Usuario
    const u = await userService.createUser({
      name: 'Cliente F6',
      email: `f6_${Date.now()}@example.com`,
      password: 'Password123'
    });

    // Categoría y producto
    let cat = await Category.findOne();
    if (!cat) cat = await Category.create({ name: 'F6Cat', slug: 'f6cat' });
    const p = await productService.createProduct({
      name: 'Prod F6', sku: 'F6-' + Date.now(), price: 50, stock: 5, categoryId: cat.id
    });

    // Crear orden (2 unidades)
    const order = await orderService.createOrder(u.id, [{ productId: p.id, quantity: 2 }]);
    console.log('Orden creada:', order.id, order.status, order.total);

    // Obtener y actualizar estado
    const details = await orderService.getOrderById(order.id);
    console.log('Detalles OK, items:', details.Products.length);
    await orderService.updateOrderStatus(order.id, 'shipped');
    const stats = await orderService.getOrderStatistics();
    console.log('Stats:', stats);

    // Cancelar (debe devolver stock)
    const cancelled = await orderService.cancelOrder(order.id);
    console.log('Cancelada:', cancelled.status);
  } catch (e) {
    console.error('verify-order-service error:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


