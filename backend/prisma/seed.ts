// Seed script: fills the database with a realistic base, large enough to
// test real queries, pagination and performance — not just "3 fake records"
// like the original medical appointment project.
//
// Generates (by default): ~250 products, ~300 customers, ~4000 orders and
// ~10000 order items. The DATA itself (product names, categories, customer
// names/phones) is in Brazilian Portuguese on purpose — this is a Brazilian
// e-commerce store's catalog, independent of the frontend's UI language
// switcher (pt-BR/en-US/es), same way a real store's catalog language and a
// support widget's UI language are two different things.
//
// Usage: npm run db:seed  (inside backend/, with DATABASE_URL configured)
import { randomUUID } from 'node:crypto';
import { fakerPT_BR as faker } from '@faker-js/faker';
import { PrismaClient } from '@prisma/client';
import { backfillFulfilment } from './fulfilment.ts';
import { ORDER_STATUSES } from '../src/domain/value-objects/OrderStatus.ts';

const prisma = new PrismaClient();

const CUSTOMER_COUNT = 300;
const PRODUCT_COUNT = 250;
const MIN_ORDERS_PER_CUSTOMER = 1;
const MAX_ORDERS_PER_CUSTOMER = 20;
const MAX_ITEMS_PER_ORDER = 5;

// `faker.commerce.productName()` combines adjective + material + noun AT
// RANDOM (e.g. "Lustroso Madeira Atum" under "Moda") and a single price
// range per category (e.g. R$49,90–R$6.999,00 for ALL of "Informática")
// still produces nonsense, because a mouse and a laptop fall in the same
// range. That's why every catalog item carries its OWN price range —
// calibrated to what that item actually costs at retail, not the whole
// category.
type CatalogItem = { name: string; minCents: number; maxCents: number };

const PRODUCT_CATALOG: Record<string, CatalogItem[]> = {
  Eletrônicos: [
    { name: 'Smart TV 50" 4K', minCents: 180000, maxCents: 320000 },
    { name: 'Fone de Ouvido Bluetooth', minCents: 4990, maxCents: 29900 },
    { name: 'Caixa de Som Portátil', minCents: 6990, maxCents: 39900 },
    { name: 'Smartwatch Esportivo', minCents: 19900, maxCents: 89900 },
    { name: 'Carregador Portátil 10000mAh', minCents: 4990, maxCents: 14900 },
    { name: 'Câmera de Segurança Wi-Fi', minCents: 8990, maxCents: 24900 },
    { name: 'Soundbar 2.1', minCents: 29900, maxCents: 79900 },
    { name: 'Micro-ondas 20L', minCents: 39900, maxCents: 89900 },
    { name: 'Ventilador de Mesa', minCents: 4990, maxCents: 14900 },
    { name: 'Liquidificador 5 Velocidades', minCents: 8990, maxCents: 24900 },
    { name: 'Fritadeira Elétrica sem Óleo', minCents: 19900, maxCents: 49900 },
    { name: 'Cafeteira Elétrica', minCents: 14900, maxCents: 39900 },
  ],
  Informática: [
    { name: 'Notebook 15" i5', minCents: 249900, maxCents: 499900 },
    { name: 'Mouse sem Fio', minCents: 2990, maxCents: 9990 },
    { name: 'Teclado Mecânico', minCents: 14900, maxCents: 49900 },
    { name: 'Monitor 24" Full HD', minCents: 69900, maxCents: 129900 },
    { name: 'SSD 480GB', minCents: 14900, maxCents: 24900 },
    { name: 'HD Externo 1TB', minCents: 19900, maxCents: 34900 },
    { name: 'Webcam Full HD', minCents: 9990, maxCents: 24900 },
    { name: 'Headset Gamer', minCents: 14900, maxCents: 39900 },
    { name: 'Roteador Wi-Fi 6', minCents: 19900, maxCents: 49900 },
    { name: 'Impressora Multifuncional', minCents: 49900, maxCents: 99900 },
    { name: 'Pendrive 64GB', minCents: 2990, maxCents: 6990 },
    { name: 'Cadeira Gamer', minCents: 69900, maxCents: 149900 },
    { name: 'Hub USB-C', minCents: 4990, maxCents: 14900 },
  ],
  Moda: [
    { name: 'Camiseta Básica', minCents: 2990, maxCents: 5990 },
    { name: 'Calça Jeans Slim', minCents: 9990, maxCents: 19900 },
    { name: 'Jaqueta Corta-Vento', minCents: 14900, maxCents: 29900 },
    { name: 'Vestido Floral', minCents: 9990, maxCents: 19900 },
    { name: 'Tênis Casual', minCents: 12900, maxCents: 29900 },
    { name: 'Bermuda de Moletom', minCents: 6990, maxCents: 12900 },
    { name: 'Boné Aba Reta', minCents: 3990, maxCents: 7990 },
    { name: 'Óculos de Sol', minCents: 4990, maxCents: 14900 },
    { name: 'Cinto de Couro', minCents: 4990, maxCents: 9990 },
    { name: 'Mochila Executiva', minCents: 14900, maxCents: 29900 },
    { name: 'Carteira de Couro', minCents: 5990, maxCents: 12900 },
    { name: 'Blusa de Tricô', minCents: 6990, maxCents: 14900 },
  ],
  'Casa e Decoração': [
    { name: 'Jogo de Panelas Antiaderente', minCents: 14900, maxCents: 34900 },
    { name: 'Luminária de Mesa', minCents: 6990, maxCents: 14900 },
    { name: 'Tapete Antiderrapante', minCents: 4990, maxCents: 9990 },
    { name: 'Conjunto de Toalhas', minCents: 7990, maxCents: 14900 },
    { name: 'Organizador de Gavetas', minCents: 2990, maxCents: 5990 },
    { name: 'Vaso Decorativo', minCents: 3990, maxCents: 9990 },
    { name: 'Almofada Decorativa', minCents: 2990, maxCents: 5990 },
    { name: 'Jogo de Lençol Queen', minCents: 9990, maxCents: 19900 },
    { name: 'Cortina Blackout', minCents: 7990, maxCents: 14900 },
    { name: 'Espelho de Parede', minCents: 8990, maxCents: 19900 },
    { name: 'Kit de Talheres Inox', minCents: 9990, maxCents: 19900 },
    { name: 'Difusor de Aromas', minCents: 4990, maxCents: 9990 },
  ],
  'Esporte e Lazer': [
    { name: 'Bola de Futebol', minCents: 3990, maxCents: 7990 },
    { name: 'Tênis de Corrida', minCents: 19900, maxCents: 39900 },
    { name: 'Bicicleta Aro 29', minCents: 89900, maxCents: 249900 },
    { name: 'Corda de Pular', minCents: 1990, maxCents: 3990 },
    { name: 'Luva de Boxe', minCents: 6990, maxCents: 14900 },
    { name: 'Garrafa Térmica Esportiva', minCents: 3990, maxCents: 7990 },
    { name: 'Colchonete para Yoga', minCents: 4990, maxCents: 9990 },
    { name: 'Kit de Halteres', minCents: 9990, maxCents: 29900 },
    { name: 'Mochila de Trilha', minCents: 14900, maxCents: 29900 },
    { name: 'Barraca de Camping 2 Pessoas', minCents: 29900, maxCents: 59900 },
    { name: 'Relógio Esportivo GPS', minCents: 29900, maxCents: 89900 },
  ],
  'Beleza e Cuidados': [
    { name: 'Shampoo Hidratante', minCents: 1990, maxCents: 3990 },
    { name: 'Creme Hidratante Facial', minCents: 2990, maxCents: 5990 },
    { name: 'Perfume 100ml', minCents: 9990, maxCents: 24900 },
    { name: 'Secador de Cabelo', minCents: 9990, maxCents: 19900 },
    { name: 'Chapinha Profissional', minCents: 14900, maxCents: 29900 },
    { name: 'Kit de Pincéis de Maquiagem', minCents: 4990, maxCents: 9990 },
    { name: 'Protetor Solar FPS 50', minCents: 2990, maxCents: 5990 },
    { name: 'Escova de Dentes Elétrica', minCents: 9990, maxCents: 19900 },
    { name: 'Barbeador Elétrico', minCents: 9990, maxCents: 19900 },
    { name: 'Esmalte em Gel', minCents: 1990, maxCents: 3990 },
    { name: 'Óleo Capilar', minCents: 2990, maxCents: 5990 },
  ],
  Livros: [
    { name: 'Romance Best-Seller', minCents: 2990, maxCents: 4990 },
    { name: 'Livro de Receitas', minCents: 3990, maxCents: 5990 },
    { name: 'Guia de Viagem', minCents: 2990, maxCents: 4990 },
    { name: 'Biografia', minCents: 3990, maxCents: 5990 },
    { name: 'Livro Infantil Ilustrado', minCents: 2990, maxCents: 4990 },
    { name: 'Quadrinhos em HQ', minCents: 1990, maxCents: 3990 },
    { name: 'Dicionário Português-Inglês', minCents: 4990, maxCents: 7990 },
    { name: 'Livro de Autoajuda', minCents: 2990, maxCents: 4990 },
    { name: 'Romance de Fantasia', minCents: 3990, maxCents: 5990 },
    { name: 'Agenda Planner Anual', minCents: 3990, maxCents: 6990 },
    { name: 'Caderno de Desenho', minCents: 1990, maxCents: 3990 },
  ],
  Brinquedos: [
    { name: 'Quebra-Cabeça 1000 Peças', minCents: 3990, maxCents: 7990 },
    { name: 'Boneca de Vinil', minCents: 4990, maxCents: 9990 },
    { name: 'Carrinho de Controle Remoto', minCents: 9990, maxCents: 19900 },
    { name: 'Blocos de Montar', minCents: 7990, maxCents: 19900 },
    { name: 'Pelúcia Urso', minCents: 2990, maxCents: 5990 },
    { name: 'Jogo de Tabuleiro', minCents: 6990, maxCents: 14900 },
    { name: 'Patinete Infantil', minCents: 14900, maxCents: 29900 },
    { name: 'Kit de Massinha de Modelar', minCents: 2990, maxCents: 5990 },
    { name: 'Bicicleta Infantil Aro 16', minCents: 29900, maxCents: 59900 },
    { name: 'Boneco de Super-Herói', minCents: 3990, maxCents: 7990 },
    { name: 'Jogo da Memória', minCents: 1990, maxCents: 3990 },
  ],
  'Pet Shop': [
    { name: 'Ração para Cães Adultos', minCents: 4990, maxCents: 14900 },
    { name: 'Ração para Gatos Filhotes', minCents: 4990, maxCents: 14900 },
    { name: 'Coleira Ajustável', minCents: 1990, maxCents: 4990 },
    { name: 'Brinquedo Mordedor', minCents: 1990, maxCents: 3990 },
    { name: 'Cama para Pets', minCents: 7990, maxCents: 19900 },
    { name: 'Areia Higiênica para Gatos', minCents: 2990, maxCents: 6990 },
    { name: 'Comedouro Duplo Inox', minCents: 2990, maxCents: 5990 },
    { name: 'Shampoo para Pets', minCents: 2990, maxCents: 4990 },
    { name: 'Guia Retrátil', minCents: 3990, maxCents: 7990 },
    { name: 'Casinha para Cães', minCents: 9990, maxCents: 24900 },
    { name: 'Arranhador para Gatos', minCents: 7990, maxCents: 19900 },
  ],
  'Alimentos e Bebidas': [
    { name: 'Café em Grãos 500g', minCents: 1990, maxCents: 3990 },
    { name: 'Azeite Extra Virgem', minCents: 2990, maxCents: 5990 },
    { name: 'Chocolate ao Leite', minCents: 990, maxCents: 2990 },
    { name: 'Vinho Tinto Seco', minCents: 3990, maxCents: 9990 },
    { name: 'Mel Puro 300g', minCents: 1990, maxCents: 3990 },
    { name: 'Barra de Cereal', minCents: 490, maxCents: 990 },
    { name: 'Chá Verde em Sachês', minCents: 990, maxCents: 2990 },
    { name: 'Granola Tradicional', minCents: 1490, maxCents: 2990 },
    { name: 'Suco Integral de Uva', minCents: 990, maxCents: 1990 },
    { name: 'Pasta de Amendoim', minCents: 1490, maxCents: 2990 },
    { name: 'Macarrão Integral', minCents: 490, maxCents: 990 },
  ],
};

const CATEGORIES = Object.keys(PRODUCT_CATALOG);

// Suffixes neutral enough to fit ANY product (unlike a random material) —
// and when one is used, the price goes up a bit (10–30%), because a
// "Premium" version costing the same as the regular one is also
// disproportionate.
const VARIANT_SUFFIXES = ['Premium', 'Plus', 'Pro', 'Compacto', 'Edição Especial'];

function pickProduct(category: string): { name: string; priceCents: number } {
  const item = faker.helpers.arrayElement(PRODUCT_CATALOG[category]!);
  const basePrice = faker.number.int({ min: item.minCents, max: item.maxCents });

  const hasVariant = faker.datatype.boolean({ probability: 0.3 });
  if (!hasVariant) return { name: item.name, priceCents: basePrice };

  const suffix = faker.helpers.arrayElement(VARIANT_SUFFIXES);
  const markup = faker.number.float({ min: 1.1, max: 1.3, fractionDigits: 2 });
  return { name: `${item.name} ${suffix}`, priceCents: Math.round(basePrice * markup) };
}

function buildProductDescription(name: string, category: string): string {
  // Deliberately simple description, coherent with the category — instead of
  // `faker.commerce.productDescription()`, which also mixes attributes at
  // random (e.g. "85 GB RAM" for a food item).
  return `${name}, produto da categoria ${category}. Ótimo custo-benefício e pronta entrega.`;
}

// Valid Brazilian area codes (DDDs) — avoids generating a phone with a code
// that doesn't exist. Official Anatel list, by region.
const VALID_DDDS = [
  '11', '12', '13', '14', '15', '16', '17', '18', '19', // SP
  '21', '22', '24', // RJ
  '27', '28', // ES
  '31', '32', '33', '34', '35', '37', '38', // MG
  '41', '42', '43', '44', '45', '46', // PR
  '47', '48', '49', // SC
  '51', '53', '54', '55', // RS
  '61', // DF
  '62', '64', // GO
  '63', // TO
  '65', '66', // MT
  '67', // MS
  '68', // AC
  '69', // RO
  '71', '73', '74', '75', '77', // BA
  '79', // SE
  '81', '87', // PE
  '82', // AL
  '83', // PB
  '84', // RN
  '85', '88', // CE
  '86', '89', // PI
  '91', '93', '94', // PA
  '92', '97', // AM
  '95', // RR
  '96', // AP
  '98', '99', // MA
];

// Brazilian mobile number: valid DDD + "9" (mandatory 9th digit) + 8 digits,
// always in the same "(DD) 9XXXX-XXXX" format — instead of the generic
// `faker.phone.number()`, which can generate an invalid DDD and mixes
// different formats.
function buildPhoneNumber(): string {
  const ddd = faker.helpers.arrayElement(VALID_DDDS);
  const firstBlock = faker.string.numeric(4);
  const secondBlock = faker.string.numeric(4);
  return `(${ddd}) 9${firstBlock}-${secondBlock}`;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function clearDatabase() {
  console.log('🧹 Clearing tables...');
  await prisma.complaint.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
}

async function seedProducts() {
  console.log(`🛍️  Generating ${PRODUCT_COUNT} products...`);

  // Unique SKUs: a Set guarantees no collision (the column is @unique in the schema).
  const usedSkus = new Set<string>();
  function buildUniqueSku(): string {
    let sku = faker.string.alphanumeric({ length: 8, casing: 'upper' });
    while (usedSkus.has(sku)) {
      sku = faker.string.alphanumeric({ length: 8, casing: 'upper' });
    }
    usedSkus.add(sku);
    return sku;
  }

  const products = Array.from({ length: PRODUCT_COUNT }, () => {
    const category = faker.helpers.arrayElement(CATEGORIES);
    const { name, priceCents } = pickProduct(category);
    return {
      id: randomUUID(),
      sku: buildUniqueSku(),
      name,
      description: buildProductDescription(name, category),
      category,
      priceCents,
      stock: faker.number.int({ min: 0, max: 500 }),
    };
  });

  for (const batch of chunk(products, 500)) {
    await prisma.product.createMany({ data: batch });
  }

  return products;
}

async function seedCustomers() {
  console.log(`👤 Generating ${CUSTOMER_COUNT} customers...`);

  // Unique emails: a Set guarantees no collision (the column is @unique in
  // the schema) — repeated names (e.g. two "João Silva") would otherwise
  // generate the same email.
  const usedEmails = new Set<string>();
  function buildUniqueEmail(firstName: string, lastName: string): string {
    let email = faker.internet.email({ firstName, lastName }).toLowerCase();
    while (usedEmails.has(email)) {
      email = faker.internet.email({ firstName, lastName }).toLowerCase();
    }
    usedEmails.add(email);
    return email;
  }

  const customers = Array.from({ length: CUSTOMER_COUNT }, () => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      id: randomUUID(),
      name: `${firstName} ${lastName}`,
      // Passing first/last name explicitly keeps the email tied to the
      // customer's actual name, instead of a disconnected random handle.
      email: buildUniqueEmail(firstName, lastName),
      phone: buildPhoneNumber(),
    };
  });

  for (const batch of chunk(customers, 500)) {
    await prisma.customer.createMany({ data: batch, skipDuplicates: true });
  }

  return customers;
}

async function seedOrders(
  customers: { id: string }[],
  products: { id: string; name: string; priceCents: number }[],
) {
  console.log('📦 Generating orders and order items...');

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

  console.log(`   → ${orders.length} orders, ${orderItems.length} items`);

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
  await backfillFulfilment(prisma);

  console.log('\n✅ Seed complete:');
  console.log(`   Products: ${products.length}`);
  console.log(`   Customers: ${customers.length}`);
  console.log(`   Orders: ${orders.length}`);
  console.log(`   Order items: ${orderItems.length}`);
  console.log(`\n   Example order to test the chat: ${orders[0]?.number}`);
}

main()
  .catch((error) => {
    console.error('❌ Error running the seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
