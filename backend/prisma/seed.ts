// Script de seed: popula o banco com uma base realista e grande o suficiente
// para você testar consultas, paginação e performance de verdade — não só
// "3 registros fake" como no projeto de agendamento médico original.
//
// Gera (por padrão): ~250 produtos, ~300 clientes, ~4000 pedidos e ~10000 itens
// de pedido, com nomes/endereços em pt-BR (via @faker-js/faker).
//
// Uso: npm run db:seed  (dentro de backend/, com DATABASE_URL configurada)
import { randomUUID } from 'node:crypto';
import { fakerPT_BR as faker } from '@faker-js/faker';
import { PrismaClient } from '@prisma/client';
import { ORDER_STATUSES } from '../src/domain/value-objects/OrderStatus.ts';

const prisma = new PrismaClient();

const CUSTOMER_COUNT = 300;
const PRODUCT_COUNT = 250;
const MIN_ORDERS_PER_CUSTOMER = 1;
const MAX_ORDERS_PER_CUSTOMER = 20;
const MAX_ITEMS_PER_ORDER = 5;

// Categorias de um catálogo de e-commerce genérico — dá pra trocar por um
// dataset real (ex.: Fake Store API, Kaggle "E-commerce Products") se quiser
// mais variedade; aqui optamos por gerar localmente para o seed não depender
// de rede/API externa disponível no momento de rodar o projeto.
const CATEGORIES = [
  'Eletrônicos',
  'Informática',
  'Moda',
  'Casa e Decoração',
  'Esporte e Lazer',
  'Beleza e Cuidados',
  'Livros',
  'Brinquedos',
  'Pet Shop',
  'Alimentos e Bebidas',
];

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function clearDatabase() {
  console.log('🧹 Limpando tabelas...');
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
}

async function seedProducts() {
  console.log(`🛍️  Gerando ${PRODUCT_COUNT} produtos...`);
  const products = Array.from({ length: PRODUCT_COUNT }, () => {
    const category = faker.helpers.arrayElement(CATEGORIES);
    return {
      id: randomUUID(),
      sku: faker.string.alphanumeric({ length: 8, casing: 'upper' }),
      name: faker.commerce.productName(),
      description: faker.commerce.productDescription(),
      category,
      priceCents: faker.number.int({ min: 1990, max: 499900 }),
      stock: faker.number.int({ min: 0, max: 500 }),
    };
  });

  for (const batch of chunk(products, 500)) {
    await prisma.product.createMany({ data: batch });
  }

  return products;
}

async function seedCustomers() {
  console.log(`👤 Gerando ${CUSTOMER_COUNT} clientes...`);
  const customers = Array.from({ length: CUSTOMER_COUNT }, () => ({
    id: randomUUID(),
    name: faker.person.fullName(),
    email: faker.internet.email().toLowerCase(),
    phone: faker.phone.number(),
  }));

  for (const batch of chunk(customers, 500)) {
    await prisma.customer.createMany({ data: batch, skipDuplicates: true });
  }

  return customers;
}

async function seedOrders(
  customers: { id: string }[],
  products: { id: string; name: string; priceCents: number }[],
) {
  console.log('📦 Gerando pedidos e itens de pedido...');

  const orders: {
    id: string;
    number: string;
    status: string;
    customerId: string;
    totalCents: number;
    createdAt: Date;
  }[] = [];

  const orderItems: {
    id: string;
    orderId: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPriceCents: number;
  }[] = [];

  let orderSequence = 1;

  for (const customer of customers) {
    const ordersForThisCustomer = faker.number.int({
      min: MIN_ORDERS_PER_CUSTOMER,
      max: MAX_ORDERS_PER_CUSTOMER,
    });

    for (let i = 0; i < ordersForThisCustomer; i++) {
      const orderId = randomUUID();
      const itemsCount = faker.number.int({ min: 1, max: MAX_ITEMS_PER_ORDER });
      const chosenProducts = faker.helpers.arrayElements(products, itemsCount);

      let totalCents = 0;
      for (const product of chosenProducts) {
        const quantity = faker.number.int({ min: 1, max: 3 });
        const lineTotal = product.priceCents * quantity;
        totalCents += lineTotal;

        orderItems.push({
          id: randomUUID(),
          orderId,
          productId: product.id,
          productName: product.name,
          quantity,
          unitPriceCents: product.priceCents,
        });
      }

      orders.push({
        id: orderId,
        number: `ORD-${String(orderSequence).padStart(6, '0')}`,
        status: faker.helpers.arrayElement(ORDER_STATUSES),
        customerId: customer.id,
        totalCents,
        createdAt: faker.date.past({ years: 2 }),
      });

      orderSequence++;
    }
  }

  console.log(`   → ${orders.length} pedidos, ${orderItems.length} itens`);

  for (const batch of chunk(orders, 1000)) {
    await prisma.order.createMany({ data: batch });
  }
  for (const batch of chunk(orderItems, 1000)) {
    await prisma.orderItem.createMany({ data: batch });
  }

  return { orders, orderItems };
}

async function main() {
  await clearDatabase();
  const products = await seedProducts();
  const customers = await seedCustomers();
  const { orders, orderItems } = await seedOrders(customers, products);

  console.log('\n✅ Seed concluído:');
  console.log(`   Produtos: ${products.length}`);
  console.log(`   Clientes: ${customers.length}`);
  console.log(`   Pedidos: ${orders.length}`);
  console.log(`   Itens de pedido: ${orderItems.length}`);
  console.log(`\n   Exemplo de pedido para testar o chat: ${orders[0]?.number}`);
}

main()
  .catch((error) => {
    console.error('❌ Erro ao rodar o seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
