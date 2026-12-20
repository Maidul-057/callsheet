import { MongoClient } from 'mongodb';

let indexesReady = null;

export async function getDb() {
  // MONGODB_URI is the normal place for the connection string. If it was put
  // in MONGODB_DB by mistake, use it from there and keep the default name.
  const dbVar = process.env.MONGODB_DB || '';
  const dbIsUri = /^mongodb(\+srv)?:\/\//.test(dbVar);
  const uri = process.env.MONGODB_URI || (dbIsUri ? dbVar : '');
  if (!uri) throw new Error('MONGODB_URI is not set');
  if (!globalThis._mongoClient) {
    globalThis._mongoClient = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 }).connect()
      .catch((e) => { globalThis._mongoClient = null; throw e; });
  }
  const client = await globalThis._mongoClient;
  const db = client.db(dbIsUri ? 'callsheet' : (dbVar || 'callsheet'));
  if (!indexesReady) indexesReady = ensureIndexes(db).catch(() => { indexesReady = null; });
  await indexesReady;
  return db;
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('cache').createIndex({ key: 1 }, { unique: true }),
    db.collection('cache').createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('predictions').createIndex({ userId: 1, fixtureId: 1 }, { unique: true }),
    db.collection('predictions').createIndex({ settled: 1, ts: 1 }),
    db.collection('experts').createIndex({ fixtureId: 1 }),
    db.collection('experts').createIndex({ settled: 1, ts: 1 }),
    db.collection('leagues').createIndex({ code: 1 }, { unique: true }),
    db.collection('alerts').createIndex({ userId: 1, fixtureId: 1 }, { unique: true }),
    db.collection('sent').createIndex({ userId: 1, fixtureId: 1, type: 1 }, { unique: true }),
    db.collection('pushsubs').createIndex({ endpoint: 1 }, { unique: true })
  ]);
}
