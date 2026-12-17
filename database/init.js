import { closeMongo, connectMongo } from '../server/mongo.js';

const db = await connectMongo();

await Promise.all([
  db.collection('users').createIndex({ email: 1 }, { unique: true }),
  db.collection('users').createIndex({ organization_id: 1, role: 1 }),
  db.collection('role_permissions').createIndex({ organization_id: 1, role: 1 }, { unique: true }),
  db.collection('leads').createIndex({ organization_id: 1, phone_normalized: 1 }, { unique: true, sparse: true }),
  db.collection('leads').createIndex({ organization_id: 1, status: 1 }),
  db.collection('properties').createIndex({ organization_id: 1, status: 1 }),
  db.collection('followups').createIndex({ organization_id: 1, followup_date: 1, status: 1 }),
  db.collection('notifications').createIndex({ organization_id: 1, user_id: 1, created_at: -1 }),
  db.collection('lead_history').createIndex({ organization_id: 1, lead_id: 1, sequence_no: 1 }),
  db.collection('audit_logs').createIndex({ organization_id: 1, created_at: -1 })
]);

console.log('MongoDB indexes are ready.');
await closeMongo();
