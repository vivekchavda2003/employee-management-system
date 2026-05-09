import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Role } from './common/enums/role.enum';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const adminModel = app.get(getModelToken('Admin'));

  const existing = await adminModel.findOne({ email: 'superadmin@ems.com' });
  if (existing) {
    console.log('✅ Super admin already exists, skipping seed');
    await app.close();
    return;
  }

  const hashed = await bcrypt.hash('Admin@123', 10);

  await adminModel.create({
    name: 'Super Admin',
    email: 'superadmin@ems.com',
    password: hashed,
    role: Role.SUPER_ADMIN,
  });

  console.log(' Super admin seeded successfully!');
  console.log(' Email:    superadmin@ems.com');
  console.log(' Password: Admin@123');

  await app.close();
}

seed().catch((err) => {
  console.error(' Seed failed:', err);
  process.exit(1);
});