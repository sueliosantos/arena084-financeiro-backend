-- CreateTable
CREATE TABLE "datas_importantes" (
    "id" SERIAL NOT NULL,
    "data" DATE NOT NULL,
    "descricao" TEXT NOT NULL,
    "observacao" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "datas_importantes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "datas_importantes_data_idx" ON "datas_importantes"("data");
