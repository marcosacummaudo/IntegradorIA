const { testConnection } = require('./config/database');

async function test() {
  await testConnection();
  process.exit(0);
}

test();


