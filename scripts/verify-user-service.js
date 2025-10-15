const { sequelize } = require('../models');
const userService = require('../services/userService');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    // Crear usuario de prueba
    const u = await userService.createUser({
      name: 'Usuario Demo',
      email: `demo_${Date.now()}@example.com`,
      password: 'Password123',
      role: 'user'
    });
    console.log('Usuario creado:', u.id, u.email);

    // Obtener por id (sin password)
    const fetched = await userService.getUserById(u.id);
    console.log('Get by id OK:', fetched && fetched.email);

    // Listado paginado
    const list = await userService.getAllUsers(1, 5);
    console.log('Listado usuarios total:', list.total);

    // Activos
    const actives = await userService.getActiveUsers();
    console.log('Activos:', actives.length);

    // Stats por rol
    const stats = await userService.countUsersByRole();
    console.log('Stats roles:', stats);
  } catch (e) {
    console.error('Error verify-user-service:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


