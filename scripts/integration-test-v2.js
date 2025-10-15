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
    const user = await userService.createUser({
      name: 'End2End',
      email: `e2e_${Date.now()}@example.com`,
      password: 'Password123'
    });

    // Categoría + Productos
    let cat = await Category.findOne();
    if (!cat) cat = await Category.create({ name: 'E2E', slug: 'e2e' });
    const p1 = await productService.createProduct({ name: 'P1', sku: 'E2E1-' + Date.now(), price: 10, stock: 3, categoryId: cat.id });
    const p2 = await productService.createProduct({ name: 'P2', sku: 'E2E2-' + Date.now(), price: 15, stock: 2, categoryId: cat.id });

    // Crear orden con múltiples items
    const order = await orderService.createOrder(user.id, [
      { productId: p1.id, quantity: 2 },
      { productId: p2.id, quantity: 1 }
    ]);
    console.log('Orden E2E:', order.id, order.total, order.status);

    // Detalles
    const details = await orderService.getOrderDetails(order.id);
    console.log('Items en orden:', details.Products.length);

    // Órdenes del usuario
    const uOrders = await orderService.getUserOrders(user.id, 1, 10);
    console.log('Órdenes del usuario:', uOrders.total);

    // Listado general por estado
    const all = await orderService.getAllOrders({ status: 'paid' }, 1, 5);
    console.log('Órdenes pagadas:', all.total);

    console.log('✅ Integración v2 OK');
  } catch (e) {
    console.error('❌ Error integración v2:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


