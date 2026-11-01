-- CreateTable
CREATE TABLE "vendas_ativos" (
    "id" SERIAL NOT NULL,
    "data" DATE NOT NULL,
    "ativo" TEXT NOT NULL,
    "quantidade" DECIMAL(14,4) NOT NULL,
    "valorCompra" DECIMAL(14,4) NOT NULL,
    "valorVenda" DECIMAL(14,4) NOT NULL,
    "tipo" TEXT NOT NULL,
    "observacao" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendas_ativos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendas_ativos_data_idx" ON "vendas_ativos"("data");
