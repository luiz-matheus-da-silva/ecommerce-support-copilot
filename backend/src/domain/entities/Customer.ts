// Entidade de domínio: um objeto simples (plain TS type), sem nada de Prisma/HTTP.
// A camada de infraestrutura (PrismaCustomerRepository) é quem traduz o registro
// do banco para este formato — o domínio nunca "sabe" que existe um Postgres.
export type Customer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: Date;
};
