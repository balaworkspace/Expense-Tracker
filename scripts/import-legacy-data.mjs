// One-time import of the old JSON-file data (users.json, expenses.json, budgets.json) into MongoDB.
// Usage: MONGODB_URI=... node scripts/import-legacy-data.mjs <folder-with-the-json-files>
// Passwords are hashed during import. Existing records (same id / username) are skipped, so it is safe to re-run.
import { readFile } from "node:fs/promises"
import path from "node:path"
import { MongoClient } from "mongodb"
import bcrypt from "bcryptjs"

const dir = process.argv[2]
if (!dir || !process.env.MONGODB_URI) {
  console.error("Usage: MONGODB_URI=... node scripts/import-legacy-data.mjs <folder>")
  process.exit(1)
}

const read = async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8").catch(() => "[]"))
const client = await new MongoClient(process.env.MONGODB_URI).connect()
const db = client.db(process.env.MONGODB_DB || "expense-tracker")

async function insertAll(name, docs, key) {
  let added = 0
  for (const doc of docs) {
    const exists = await db.collection(name).findOne({ [key]: doc[key] })
    if (!exists) {
      await db.collection(name).insertOne(doc)
      added++
    }
  }
  console.log(`${name}: ${added} added, ${docs.length - added} skipped`)
}

const users = await Promise.all(
  (await read("users.json")).map(async ({ id, username, password }) => ({
    id,
    username,
    passwordHash: await bcrypt.hash(password, 10),
    createdAt: new Date().toISOString(),
  })),
)
await insertAll("users", users, "username")
await insertAll("expenses", await read("expenses.json"), "id")
await insertAll("budgets", await read("budgets.json"), "id")
await client.close()
