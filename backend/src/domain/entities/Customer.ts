// Domain entity: a plain TS type, with nothing from Prisma/HTTP.
// The infrastructure layer (PrismaCustomerRepository) translates the database
// record into this shape — the domain never "knows" Postgres exists.
export type Customer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: Date;
};
