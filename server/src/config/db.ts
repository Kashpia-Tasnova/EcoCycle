
import { MongoClient, Db } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "MONGODB_URI is not defined in the environment variables."
  );
}

const DATABASE_NAME = "ecocycle";

let client: MongoClient;
let database: Db;

let connectionPromise: Promise<Db> | null = null;

export const connectDB = async (): Promise<Db> => {
  if (database) {
    return database;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  client = new MongoClient(MONGODB_URI);

  connectionPromise = (async () => {
    try {
      await client.connect();

      database = client.db(DATABASE_NAME);

      await database.command({ ping: 1 });

      console.log("MongoDB Atlas connected successfully!");

      return database;
    } catch (error) {
      connectionPromise = null;

      console.error("MongoDB connection failed:", error);

      throw error;
    }
  })();

  return connectionPromise;
};

export const getDB = (): Db => {
  if (!database) {
    throw new Error("Database is not connected yet.");
  }

  return database;
};
