CREATE EXTENSION IF NOT EXISTS vector;

-- CreateTable
CREATE TABLE "product_embeddings" (
    "productId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "embedding" vector(384) NOT NULL,

    CONSTRAINT "product_embeddings_pkey" PRIMARY KEY ("productId")
);

-- AddForeignKey
ALTER TABLE "product_embeddings" ADD CONSTRAINT "product_embeddings_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
