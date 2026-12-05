import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "skincare_store_v2";

declare global {
  // eslint-disable-next-line no-var
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient> | undefined;

export function getDatabase(): Promise<Db> {
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (process.env.NODE_ENV === "development") {
    global.mongoClientPromise ??= connect(uri);
    clientPromise = global.mongoClientPromise;
  } else {
    clientPromise ??= connect(uri);
  }
  return clientPromise.then((client) => client.db(dbName));
}

function connect(connectionString: string): Promise<MongoClient> {
  return new MongoClient(connectionString, { serverSelectionTimeoutMS: 5000 })
    .connect()
    .catch((error: unknown) => {
      clientPromise = undefined;
      global.mongoClientPromise = undefined;
      throw error;
    });
}

