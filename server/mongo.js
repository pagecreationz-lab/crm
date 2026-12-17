import 'dotenv/config';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const databaseName = process.env.MONGODB_DB || 'ease_home_crm';

let client;
let database;

export async function connectMongo() {
  if (database) return database;
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  database = client.db(databaseName);
  await database.command({ ping: 1 });
  return database;
}

export function mongoDb() {
  if (!database) throw new Error('MongoDB is not connected');
  return database;
}

export async function closeMongo() {
  if (client) await client.close();
  client = undefined;
  database = undefined;
}

export function idFilter(id) {
  const numeric = Number(id);
  return Number.isFinite(numeric) && String(numeric) === String(id)
    ? { $or: [{ id: String(id) }, { id: numeric }] }
    : { id: String(id) };
}

export function publicDocument(document) {
  if (!document) return null;
  const { _id, password_hash, ...safe } = document;
  return safe;
}
