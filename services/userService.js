// services/userService.js
// Servicio de Usuarios: CRUD, paginación, soft delete y estadísticas

const { models, Sequelize } = require('../models');
const { User } = models;

async function createUser(data) {
  try {
    const { name, email, password, role } = data;
    if (!name || !email || !password) {
      throw new Error('Nombre, email y contraseña son requeridos');
    }
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user'
    });
    const json = user.toJSON();
    delete json.password;
    return json;
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw new Error('El email ya está registrado');
    }
    if (error.name === 'SequelizeValidationError') {
      throw new Error(error.errors.map((e) => e.message).join(', '));
    }
    throw error;
  }
}

async function getUserById(id) {
  try {
    const user = await User.findByPk(id, { attributes: { exclude: ['password'] } });
    return user ? user.toJSON() : null;
  } catch (error) {
    throw new Error(`Error al obtener usuario: ${error.message}`);
  }
}

async function getUserByEmail(email) {
  try {
    const user = await User.findOne({ where: { email } });
    return user || null; // incluye password para login
  } catch (error) {
    throw new Error(`Error al buscar usuario por email: ${error.message}`);
  }
}

async function updateUser(id, data) {
  try {
    const user = await User.findByPk(id);
    if (!user) throw new Error('Usuario no encontrado');

    const allowed = ['name', 'email', 'password', 'isActive'];
    const updates = {};
    for (const key of allowed) {
      if (data[key] !== undefined) updates[key] = data[key];
    }

    await user.update(updates);
    const json = user.toJSON();
    delete json.password;
    return json;
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw new Error('El email ya está en uso');
    }
    if (error.name === 'SequelizeValidationError') {
      throw new Error(error.errors.map((e) => e.message).join(', '));
    }
    throw error;
  }
}

async function deleteUser(id) {
  try {
    const user = await User.findByPk(id);
    if (!user) return false;
    await user.destroy(); // paranoid: true → soft delete
    return true;
  } catch (error) {
    throw new Error(`Error al eliminar usuario: ${error.message}`);
  }
}

async function getAllUsers(page = 1, limit = 10) {
  try {
    const p = Math.max(1, parseInt(page));
    const l = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (p - 1) * l;

    const { count, rows } = await User.findAndCountAll({
      attributes: { exclude: ['password'] },
      limit: l,
      offset,
      order: [['createdAt', 'DESC']]
    });

    return {
      users: rows.map((u) => u.toJSON()),
      total: count,
      totalPages: Math.ceil(count / l),
      currentPage: p,
      perPage: l
    };
  } catch (error) {
    throw new Error(`Error al obtener usuarios: ${error.message}`);
  }
}

async function getActiveUsers() {
  try {
    const users = await User.findAll({
      where: { isActive: true },
      attributes: { exclude: ['password'] },
      order: [['name', 'ASC']]
    });
    return users.map((u) => u.toJSON());
  } catch (error) {
    throw new Error(`Error al obtener usuarios activos: ${error.message}`);
  }
}

async function countUsersByRole() {
  try {
    const rows = await User.findAll({
      attributes: ['role', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
      group: ['role']
    });
    const result = { user: 0, admin: 0 };
    for (const r of rows) {
      result[r.role] = parseInt(r.get('count'));
    }
    return result;
  } catch (error) {
    throw new Error(`Error al contar usuarios por rol: ${error.message}`);
  }
}

module.exports = {
  createUser,
  getUserById,
  getUserByEmail,
  updateUser,
  deleteUser,
  getAllUsers,
  getActiveUsers,
  countUsersByRole
};


