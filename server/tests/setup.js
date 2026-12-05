process.env.NODE_ENV = "test";
process.env.SMS_PROVIDER = "msg91";

const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const { resolveLocalMongodBinary } = require("../config/db");

let mongod;

beforeAll(async () => {
  const systemBinary = resolveLocalMongodBinary();
  mongod = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

beforeEach(async () => {
  const collections = await mongoose.connection.db?.collections();
  if (!collections) return;
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});
