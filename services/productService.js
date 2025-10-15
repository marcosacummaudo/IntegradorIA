// services/productService.js
// Servicio de Productos: CRUD, filtros, stock y agregaciones

const { models, Sequelize } = require('../models');
const { Product, Category, OrderProduct } = models;

function sanitizeProduct(productInstance) {
  if (!productInstance) return null;
  return productInstance.toJSON();
}

async function createProduct(data) {
  try {
    const { name, sku, price, stock = 0, categoryId } = data;
    if (!name || !sku || price === undefined || categoryId === undefined) {
      throw new Error('Nombre, SKU, precio y categoryId son requeridos');
    }
    if (Number(price) <= 0) throw new Error('El precio debe ser mayor a 0');
    if (Number(stock) < 0) throw new Error('El stock no puede ser negativo');

    // Validar categoría existente
    const category = await Category.findByPk(categoryId);
    if (!category) throw new Error('La categoría no existe');

    const product = await Product.create({ name, sku, price, stock, categoryId });
    return sanitizeProduct(product);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw new Error('El SKU ya está en uso');
    }
    if (error.name === 'SequelizeValidationError') {
      throw new Error(error.errors.map((e) => e.message).join(', '));
    }
    throw error;
  }
}

async function getAllProducts(page = 1, limit = 10, filters = {}) {
  try {
    const p = Math.max(1, parseInt(page));
    const l = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (p - 1) * l;

    const where = {};
    if (filters.q) {
      where.name = { [Sequelize.Op.iLike]: `%${filters.q}%` };
    }
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.priceMin !== undefined) where.price = { ...(where.price || {}), [Sequelize.Op.gte]: Number(filters.priceMin) };
    if (filters.priceMax !== undefined) where.price = { ...(where.price || {}), [Sequelize.Op.lte]: Number(filters.priceMax) };
    if (filters.stockMin !== undefined) where.stock = { ...(where.stock || {}), [Sequelize.Op.gte]: Number(filters.stockMin) };

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [{ model: Category, as: 'Category', required: false }],
      limit: l,
      offset,
      order: [['createdAt', 'DESC']]
    });

    return {
      products: rows.map((r) => sanitizeProduct(r)),
      total: count,
      totalPages: Math.ceil(count / l),
      currentPage: p,
      perPage: l
    };
  } catch (error) {
    throw new Error(`Error al obtener productos: ${error.message}`);
  }
}

async function getProductById(id) {
  try {
    const product = await Product.findByPk(id, {
      include: [{ model: Category, as: 'Category', required: false }]
    });
    return sanitizeProduct(product);
  } catch (error) {
    throw new Error(`Error al obtener producto: ${error.message}`);
  }
}

async function updateProduct(id, data) {
  try {
    const product = await Product.findByPk(id);
    if (!product) throw new Error('Producto no encontrado');

    const allowed = ['name', 'sku', 'price', 'stock', 'categoryId'];
    const updates = {};
    for (const k of allowed) if (data[k] !== undefined) updates[k] = data[k];

    if (updates.price !== undefined && Number(updates.price) <= 0) {
      throw new Error('El precio debe ser mayor a 0');
    }
    if (updates.stock !== undefined && Number(updates.stock) < 0) {
      throw new Error('El stock no puede ser negativo');
    }
    if (updates.categoryId !== undefined) {
      const category = await Category.findByPk(updates.categoryId);
      if (!category) throw new Error('La categoría no existe');
    }

    await product.update(updates);
    return sanitizeProduct(product);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw new Error('El SKU ya está en uso');
    }
    if (error.name === 'SequelizeValidationError') {
      throw new Error(error.errors.map((e) => e.message).join(', '));
    }
    throw error;
  }
}

async function deleteProduct(id) {
  try {
    const product = await Product.findByPk(id);
    if (!product) return false;
    await product.destroy(); // hard delete
    return true;
  } catch (error) {
    throw new Error(`Error al eliminar producto: ${error.message}`);
  }
}

async function updateStock(productId, delta) {
  const t = await models.User.sequelize.transaction();
  try {
    const product = await Product.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!product) throw new Error('Producto no encontrado');
    const newStock = Number(product.stock) + Number(delta);
    if (newStock < 0) throw new Error('Stock insuficiente');
    product.stock = newStock;
    await product.save({ transaction: t });
    await t.commit();
    return sanitizeProduct(product);
  } catch (error) {
    await t.rollback();
    throw new Error(`Error al actualizar stock: ${error.message}`);
  }
}

async function checkStock(productId, qty) {
  try {
    const product = await Product.findByPk(productId);
    if (!product) return { exists: false, available: 0, ok: false };
    const available = Number(product.stock);
    return { exists: true, available, ok: available >= Number(qty) };
  } catch (error) {
    throw new Error(`Error al verificar stock: ${error.message}`);
  }
}

async function searchProducts(q, page = 1, limit = 10) {
  return getAllProducts(page, limit, { q });
}

async function getProductsByCategory(categoryId, page = 1, limit = 10) {
  return getAllProducts(page, limit, { categoryId });
}

async function getTopSellingProducts(limit = 10) {
  try {
    const rows = await OrderProduct.findAll({
      attributes: [
        'productId',
        [Sequelize.fn('SUM', Sequelize.col('quantity')), 'totalSold']
      ],
      group: ['productId'],
      order: [[Sequelize.literal('"totalSold"'), 'DESC']],
      limit
    });

    const productIds = rows.map((r) => r.productId);
    const products = await Product.findAll({ where: { id: productIds } });
    const map = new Map(products.map((p) => [p.id, sanitizeProduct(p)]));

    return rows.map((r) => ({
      product: map.get(r.productId),
      totalSold: parseInt(r.get('totalSold'))
    }));
  } catch (error) {
    throw new Error(`Error al obtener más vendidos: ${error.message}`);
  }
}

async function getLowStockProducts(threshold = 5) {
  try {
    const products = await Product.findAll({
      where: { stock: { [Sequelize.Op.lte]: Number(threshold) } },
      order: [['stock', 'ASC']]
    });
    return products.map((p) => sanitizeProduct(p));
  } catch (error) {
    throw new Error(`Error al obtener stock bajo: ${error.message}`);
  }
}

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  updateStock,
  checkStock,
  searchProducts,
  getProductsByCategory,
  getTopSellingProducts,
  getLowStockProducts
};
