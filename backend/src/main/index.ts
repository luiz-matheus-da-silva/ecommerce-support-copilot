import { buildApp } from './container.ts';
import { config } from './config.ts';

const app = buildApp();

await app.listen({ port: config.port, host: '0.0.0.0' });
console.log(`🚀 Servidor rodando em http://0.0.0.0:${config.port}`);

// curl -X POST -H 'Content-type: application/json' \
//   --data '{"question": "Oi, qual o status do pedido ORD-000001?"}' \
//   localhost:3000/chat
