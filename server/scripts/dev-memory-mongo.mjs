// Dev-only helper: starts a throwaway in-memory MongoDB on 127.0.0.1:27017 (for machines without a local mongod).
// Data is lost when stopped. Run: node scripts/dev-memory-mongo.mjs (from server/)
import { MongoMemoryServer } from 'mongodb-memory-server';
const m = await MongoMemoryServer.create({ instance: { port: 27017, ip: '127.0.0.1' } });
console.log('Temporary MongoDB ready at', m.getUri());
setInterval(() => {}, 1 << 30);
