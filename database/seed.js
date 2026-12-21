import bcrypt from 'bcryptjs';
import { closeMongo, connectMongo } from '../server/mongo.js';
import { seedSnapshot } from '../server/demo-store.js';

const db = await connectMongo();
const snapshot = seedSnapshot();
const organizationId = String(snapshot.organizationId);

for (const collection of ['users', 'role_permissions', ...Object.keys(snapshot.records), 'lead_history', 'notifications', 'audit_logs']) {
  await db.collection(collection).deleteMany({ organization_id: organizationId });
}

const users = await Promise.all(snapshot.users.map(async user => ({
  ...user,
  id: String(user.id),
  organization_id: organizationId,
  email: user.email.toLowerCase(),
  password_hash: await bcrypt.hash(user.password, 12),
  created_at: new Date(),
  updated_at: new Date()
})));
users.forEach(user => delete user.password);
await db.collection('users').insertMany(users);

await db.collection('role_permissions').insertMany(Object.entries(snapshot.permissions).map(([role, permissions]) => ({
  id: `${organizationId}:${role}`,
  organization_id: organizationId,
  role,
  permissions,
  updated_at: new Date()
})));

for (const [resource, rows] of Object.entries(snapshot.records)) {
  if (!rows.length) continue;
  const documents = rows.map(row => ({
    ...row,
    id: String(row.id),
    organization_id: organizationId,
    owner_id: row.owner_id == null ? row.owner_id : String(row.owner_id),
    phone_normalized: resource === 'leads' ? String(row.phone || '').replace(/\D/g, '') : undefined,
    created_at: row.created_at ? new Date(row.created_at) : new Date(),
    updated_at: new Date()
  }));
  await db.collection(resource).insertMany(documents);
}

console.log('MongoDB sample data loaded.');
await closeMongo();
