const { sequelize, models } = require('../models');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    console.log('Modelos registrados:', Object.keys(models));
    const counts = await Promise.all([
      models.User.count(),
      models.Category.count(),
      models.Product.count(),
      models.Order.count(),
      models.OrderProduct.count()
    ]);
    console.log(
      `Conteos → Users: ${counts[0]}, Categories: ${counts[1]}, Products: ${counts[2]}, Orders: ${counts[3]}, OrderProducts: ${counts[4]}`
    );
  } catch (err) {
    console.error('Error en verificación de modelos:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();


