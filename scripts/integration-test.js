const { sequelize, models } = require('../models');
const userService = require('../services/userService');
const productService = require('../services/productService');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    const { User, Category, Product, Order, OrderProduct } = models;

    // 1) Crear usuario
    const user = await userService.createUser({
      name: 'Cliente IT',
      email: `cliente_${Date.now()}@example.com`,
      password: 'Password123',
      role: 'user'
    });
    console.log('Usuario OK:', user.email);

    // 2) Asegurar categoría y producto
    let cat = await Category.findOne();
    if (!cat) cat = await Category.create({ name: 'IT', slug: 'it' });

    const prod = await productService.createProduct({
      name: 'Notebook Demo',
      sku: 'NTB-' + Date.now(),
      price: 999.99,
      stock: 10,
      categoryId: cat.id
    });
    console.log('Producto OK:', prod.sku);

    // 3) Crear orden y línea
    const order = await Order.create({ userId: user.id, status: 'pending', total: 0 });
    const qty = 2;
    const unitPrice = prod.price;

    // verificar stock y descontar
    const s = await productService.checkStock(prod.id, qty);
    if (!s.ok) throw new Error('Stock insuficiente para la orden');
    await productService.updateStock(prod.id, -qty);

    await OrderProduct.create({ orderId: order.id, productId: prod.id, quantity: qty, unitPrice });
    await order.update({ total: Number(unitPrice) * qty, status: 'paid' });

    // 4) Consultas de verificación
    const fetchedUser = await userService.getUserById(user.id);
    const fetchedProd = await productService.getProductById(prod.id);
    const low = await productService.getLowStockProducts(1000);

    console.log('Orden OK:', order.id, 'total=', order.total);
    console.log('User fetched OK:', !!fetchedUser);
    console.log('Product fetched OK:', !!fetchedProd);
    console.log('Low stock count (<=1000):', low.length);
    console.log('✅ Integración completa OK');
  } catch (e) {
    console.error('❌ Error en integración:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


