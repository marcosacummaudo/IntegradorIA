const { sequelize, models } = require('../models');
const { Category } = models;
const productService = require('../services/productService');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    // Asegurar categoría
    let cat = await Category.findOne();
    if (!cat) {
      cat = await Category.create({ name: 'General', slug: 'general' });
    }

    // Crear producto
    const sku = 'SKU-' + Date.now();
    const p = await productService.createProduct({
      name: 'Producto Demo',
      sku,
      price: 199.99,
      stock: 3,
      categoryId: cat.id
    });
    console.log('Producto creado:', p.id, p.sku, p.stock);

    // Obtener por id
    const fetched = await productService.getProductById(p.id);
    console.log('Get by id OK:', fetched && fetched.sku);

    // Listar
    const list = await productService.getAllProducts(1, 5, { q: 'Producto' });
    console.log('Listado productos total:', list.total);

    // Stock + low stock
    const afterInc = await productService.updateStock(p.id, 5);
    console.log('Stock tras +5:', afterInc.stock);
    const low = await productService.getLowStockProducts(10);
    console.log('Low stock (<=10) count:', low.length);

    // Top selling (vacío si no hay órdenes)
    const top = await productService.getTopSellingProducts(5);
    console.log('Top selling (puede estar vacío):', top.length);
  } catch (e) {
    console.error('Error verify-product-service:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


