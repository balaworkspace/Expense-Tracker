import { MongoClient, type Db } from "mongodb"

// Reuse one connection across hot reloads (dev) and warm serverless invocations (Vercel).
const globalForMongo = globalThis as unknown as {
  _mongoClientPromise?: Promise<MongoClient>
  _mongoIndexesReady?: Promise<void>
}

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local (or your Vercel environment variables).")
  }

  if (!globalForMongo._mongoClientPromise) {
    globalForMongo._mongoClientPromise = new MongoClient(uri).connect()
  }

  const client = await globalForMongo._mongoClientPromise
  const db = client.db(process.env.MONGODB_DB || "expense-tracker")

  if (!globalForMongo._mongoIndexesReady) {
    globalForMongo._mongoIndexesReady = Promise.all([
      db.collection("users").createIndex({ username: 1 }, { unique: true }),
      db.collection("expenses").createIndex({ userId: 1, date: -1 }),
      db.collection("expenses").createIndex({ id: 1 }, { unique: true }),
      db.collection("budgets").createIndex({ userId: 1, category: 1 }, { unique: true }),
      db.collection("budgets").createIndex({ id: 1 }, { unique: true }),
    ]).then(() => undefined)
  }
  await globalForMongo._mongoIndexesReady

  return db
}
