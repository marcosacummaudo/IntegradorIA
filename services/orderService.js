// services/orderService.js
// Servicio de Órdenes: transacciones, listados y estadísticas

const { sequelize, models, Sequelize } = require('../models');
const { User, Product, Order, OrderProduct } = models;

const VALID_STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];

async function createOrder(userId, items) {
  // items: [{ productId, quantity }]
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('La orden debe contener al menos un producto');
  }

  const t = await sequelize.transaction();
  try {
    const user = await User.findByPk(userId, { transaction: t });
    if (!user) throw new Error('Usuario no encontrado');

    // Cargar productos involucrados
    const productIds = items.map(i => i.productId);
    const products = await Product.findAll({ where: { id: productIds }, transaction: t, lock: t.LOCK.UPDATE });
    if (products.length !== productIds.length) throw new Error('Algún producto no existe');

    // Map para acceso rápido
    const idToProduct = new Map(products.map(p => [p.id, p]));

    // Validar stock y calcular total
    let total = 0;
    for (const it of items) {
      const p = idToProduct.get(it.productId);
      const qty = Number(it.quantity || 0);
      if (qty <= 0) throw new Error('Cantidad inválida');
      if (p.stock < qty) throw new Error(`Stock insuficiente para ${p.name}`);
      total += Number(p.price) * qty;
    }

    // Crear orden en estado pending
    const order = await Order.create({ userId, status: 'pending', total }, { transaction: t });

    // Descontar stock y crear OrderProduct
    for (const it of items) {
      const p = idToProduct.get(it.productId);
      const qty = Number(it.quantity);
      p.stock = Number(p.stock) - qty;
      await p.save({ transaction: t });
      await OrderProduct.create({ orderId: order.id, productId: p.id, quantity: qty, unitPrice: p.price }, { transaction: t });
    }

    // Confirmar pago si se requiere (aquí dejamos 'paid' para simplificar el flujo)
    await order.update({ status: 'paid' }, { transaction: t });

    await t.commit();
    return order.toJSON();
  } catch (error) {
    await t.rollback();
    throw new Error(`Error al crear la orden: ${error.message}`);
  }
}

async function getOrderById(orderId) {
  try {
    const order = await Order.findByPk(orderId, {
      include: [
        { model: User },
        { model: Product, through: { attributes: ['quantity', 'unitPrice'] } }
      ]
    });
    return order ? order.toJSON() : null;
  } catch (error) {
    throw new Error(`Error al obtener orden: ${error.message}`);
  }
}

async function getUserOrders(userId, page = 1, limit = 10) {
  try {
    const p = Math.max(1, parseInt(page));
    const l = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (p - 1) * l;
    const { count, rows } = await Order.findAndCountAll({
      where: { userId },
      include: [{ model: Product, through: { attributes: ['quantity', 'unitPrice'] } }],
      limit: l,
      offset,
      order: [['createdAt', 'DESC']]
    });
    return {
      orders: rows.map(r => r.toJSON()),
      total: count,
      totalPages: Math.ceil(count / l),
      currentPage: p,
      perPage: l
    };
  } catch (error) {
    throw new Error(`Error al obtener órdenes del usuario: ${error.message}`);
  }
}

async function getAllOrders(filters = {}, page = 1, limit = 10) {
  try {
    const where = {};
    if (filters.status) where.status = filters.status;
    if (filters.userId) where.userId = filters.userId;
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt[Sequelize.Op.gte] = new Date(filters.startDate);
      if (filters.endDate) where.createdAt[Sequelize.Op.lte] = new Date(filters.endDate);
    }

    const p = Math.max(1, parseInt(page));
    const l = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (p - 1) * l;

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [{ model: User }],
      limit: l,
      offset,
      order: [['createdAt', 'DESC']]
    });
    return {
      orders: rows.map(r => r.toJSON()),
      total: count,
      totalPages: Math.ceil(count / l),
      currentPage: p,
      perPage: l
    };
  } catch (error) {
    throw new Error(`Error al listar órdenes: ${error.message}`);
  }
}

async function updateOrderStatus(orderId, newStatus) {
  try {
    if (!VALID_STATUSES.includes(newStatus)) throw new Error('Estado inválido');
    const order = await Order.findByPk(orderId);
    if (!order) throw new Error('Orden no encontrada');
    await order.update({ status: newStatus });
    return order.toJSON();
  } catch (error) {
    throw new Error(`Error al actualizar estado: ${error.message}`);
  }
}

async function cancelOrder(orderId) {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findByPk(orderId, { transaction: t });
    if (!order) throw new Error('Orden no encontrada');
    if (order.status === 'cancelled') return order.toJSON();

    // Cargar líneas y productos con lock
    const lines = await OrderProduct.findAll({ where: { orderId }, transaction: t });
    const productIds = lines.map(l => l.productId);
    const products = await Product.findAll({ where: { id: productIds }, transaction: t, lock: t.LOCK.UPDATE });
    const idToProduct = new Map(products.map(p => [p.id, p]));

    // Devolver stock
    for (const line of lines) {
      const p = idToProduct.get(line.productId);
      p.stock = Number(p.stock) + Number(line.quantity);
      await p.save({ transaction: t });
    }

    await order.update({ status: 'cancelled' }, { transaction: t });
    await t.commit();
    return order.toJSON();
  } catch (error) {
    await t.rollback();
    throw new Error(`Error al cancelar orden: ${error.message}`);
  }
}

async function getOrderDetails(orderId) {
  try {
    const order = await Order.findByPk(orderId, {
      include: [
        { model: User },
        { model: Product, through: { attributes: ['quantity', 'unitPrice'] } }
      ]
    });
    return order ? order.toJSON() : null;
  } catch (error) {
    throw new Error(`Error al obtener detalles de la orden: ${error.message}`);
  }
}

async function getOrderStatistics() {
  try {
    const rows = await Order.findAll({
      attributes: ['status', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
      group: ['status']
    });
    const result = { pending: 0, paid: 0, shipped: 0, cancelled: 0 };
    for (const r of rows) {
      result[r.status] = parseInt(r.get('count'));
    }
    return result;
  } catch (error) {
    throw new Error(`Error al obtener estadísticas de órdenes: ${error.message}`);
  }
}

async function getOrdersByDateRange(startDate, endDate, page = 1, limit = 10) {
  return getAllOrders({ startDate, endDate }, page, limit);
}

module.exports = {
  createOrder,
  getOrderById,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
  getOrderDetails,
  getOrderStatistics,
  getOrdersByDateRange
};


