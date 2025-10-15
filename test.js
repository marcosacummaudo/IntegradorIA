const { sequelize, models, Sequelize } = require('./models');
const userService = require('./services/userService');
const productService = require('./services/productService');
const orderService = require('./services/orderService');

async function run() {
  const results = [];
  const step = async (name, fn) => {
    try {
      await fn();
      console.log('✅', name);
      results.push({ name, ok: true });
    } catch (e) {
      console.error('❌', name, '-', e.message);
      results.push({ name, ok: false, error: e.message });
    }
  };

  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    const { User, Category, Product, Order, OrderProduct } = models;

    // Seeds
    await step('Seed categorías', async () => {
      const base = ['Tecnología', 'Hogar', 'Moda', 'Libros'];
      for (const name of base) {
        const slug = name.toLowerCase();
        await Category.findOrCreate({ where: { name }, defaults: { slug } });
      }
    });

    let testUser, adminUser;
    await step('Crear usuarios (admin + user)', async () => {
      adminUser = await userService.createUser({
        name: 'Admin', email: `admin_${Date.now()}@ex.com`, password: 'Password123', role: 'admin'
      });
      testUser = await userService.createUser({
        name: 'Usuario', email: `user_${Date.now()}@ex.com`, password: 'Password123', role: 'user'
      });
    });

    await step('Autenticación comparePassword', async () => {
      const full = await userService.getUserByEmail(testUser.email);
      const ok = await full.comparePassword('Password123');
      if (!ok) throw new Error('Password no válida');
    });

    let cat;
    await step('Seleccionar categoría', async () => {
      cat = await Category.findOne();
    });

    const createdProducts = [];
    await step('Crear 10 productos', async () => {
      for (let i = 0; i < 10; i++) {
        const p = await productService.createProduct({
          name: `Prod ${i}`, sku: 'SKU-' + Date.now() + '-' + i, price: 10 + i, stock: 5 + i, categoryId: cat.id
        });
        createdProducts.push(p);
      }
    });

    await step('Búsqueda de productos', async () => {
      const res = await productService.searchProducts('Prod', 1, 5);
      if (res.total < 1) throw new Error('Sin resultados');
    });

    let order;
    await step('Crear orden con reducción de stock', async () => {
      const items = [
        { productId: createdProducts[0].id, quantity: 2 },
        { productId: createdProducts[1].id, quantity: 1 }
      ];
      order = await orderService.createOrder(testUser.id, items);
      if (order.status !== 'paid') throw new Error('Orden no pagada');
    });

    await step('Consultar órdenes del usuario', async () => {
      const list = await orderService.getUserOrders(testUser.id, 1, 10);
      if (list.total < 1) throw new Error('Sin órdenes');
    });

    await step('Cancelar orden y devolver stock', async () => {
      const cancelled = await orderService.cancelOrder(order.id);
      if (cancelled.status !== 'cancelled') throw new Error('No cancelada');
    });

    await step('Estadísticas usuarios por rol', async () => {
      const s = await userService.countUsersByRole();
      if (s.user + s.admin < 2) throw new Error('Conteo inesperado');
    });

    await step('Low stock y top selling', async () => {
      const low = await productService.getLowStockProducts(1000);
      const top = await productService.getTopSellingProducts(5);
      if (!Array.isArray(low) || !Array.isArray(top)) throw new Error('Formato inválido');
    });

    // Resumen
    const passed = results.filter(r => r.ok).length;
    const failed = results.length - passed;
    console.log(`\nResumen: ${passed}/${results.length} pruebas OK, ${failed} fallidas`);
    if (failed > 0) process.exitCode = 1;
  } catch (e) {
    console.error('Fallo general:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

run();


