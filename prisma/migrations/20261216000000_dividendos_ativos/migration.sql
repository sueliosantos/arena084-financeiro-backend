-- CreateTable
CREATE TABLE "dividendos_ativos" (
    "id" SERIAL NOT NULL,
    "ativo" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dividendos_ativos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dividendos_ativos_ativo_key" ON "dividendos_ativos"("ativo");
