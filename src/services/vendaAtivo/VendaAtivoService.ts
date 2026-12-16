import prismaClient from '../../prisma';

type VendaAtivoData = {
  data?: string;
  ativo?: string;
  quantidade?: number | string;
  valorCompra?: number | string;
  valorVenda?: number | string;
  tipo?: string;
  observacao?: string | null;
};

class VendaAtivoService {
  async listar(ano?: number) {
    const where = ano
      ? { data: { gte: new Date(Date.UTC(ano, 0, 1)), lt: new Date(Date.UTC(ano + 1, 0, 1)) } }
      : {};
    return prismaClient.vendaAtivo.findMany({ where, orderBy: [{ data: 'asc' }, { id: 'asc' }] });
  }

  async criar(venda: VendaAtivoData) {
    return prismaClient.vendaAtivo.create({ data: this.validar(venda) });
  }

  async atualizar({ id, ...venda }: VendaAtivoData & { id: number }) {
    if (!id) throw new Error('Venda invalida');
    return prismaClient.vendaAtivo.update({ where: { id }, data: this.validar(venda) });
  }

  async remover(id: number) {
    if (!id) throw new Error('Venda invalida');
    await prismaClient.vendaAtivo.delete({ where: { id } });
    return { deleted: true };
  }

  async importar(vendas: VendaAtivoData[]) {
    if (!Array.isArray(vendas) || !vendas.length) throw new Error('Nenhuma venda para importar');
    const data = vendas.map((venda, i) => {
      try {
        return this.validar(venda);
      } catch (error: any) {
        throw new Error(`Linha ${i + 1}: ${error.message}`);
      }
    });
    const resultado = await prismaClient.vendaAtivo.createMany({ data });
    return { importadas: resultado.count };
  }

  async listarDividendos() {
    return prismaClient.dividendoAtivo.findMany({ orderBy: { ativo: 'asc' } });
  }

  /** Grava o total de dividendos do ativo; vazio/zero apaga. */
  async salvarDividendo(ativo: string, valor: number | string | null | undefined) {
    const ativoLimpo = String(ativo ?? '').trim().toUpperCase();
    if (!ativoLimpo) throw new Error('Ativo obrigatorio');
    if (valor === '' || valor === null || valor === undefined || Number(valor) === 0) {
      await prismaClient.dividendoAtivo.deleteMany({ where: { ativo: ativoLimpo } });
      return { ativo: ativoLimpo, valor: 0 };
    }
    const numero = this.normalizarNumero(valor, 'Dividendos');
    return prismaClient.dividendoAtivo.upsert({
      where: { ativo: ativoLimpo },
      create: { ativo: ativoLimpo, valor: numero },
      update: { valor: numero }
    });
  }

  private validar({ data, ativo, quantidade, valorCompra, valorVenda, tipo, observacao }: VendaAtivoData) {
    const dataVenda = new Date(`${String(data ?? '').slice(0, 10)}T00:00:00.000Z`);
    if (Number.isNaN(dataVenda.getTime())) throw new Error('Data invalida');
    const ativoLimpo = ativo?.trim().toUpperCase();
    if (!ativoLimpo) throw new Error('Ativo obrigatorio');
    const tipoLimpo = tipo?.trim().toUpperCase();
    if (!tipoLimpo) throw new Error('Tipo obrigatorio');

    return {
      data: dataVenda,
      ativo: ativoLimpo,
      quantidade: this.normalizarNumero(quantidade, 'Quantidade'),
      valorCompra: this.normalizarNumero(valorCompra, 'Valor de compra'),
      valorVenda: this.normalizarNumero(valorVenda, 'Valor de venda'),
      tipo: tipoLimpo,
      observacao: observacao?.trim() ? observacao.trim().toUpperCase() : null
    };
  }

  private normalizarNumero(valor: VendaAtivoData['quantidade'], campo: string) {
    const numero = Number(valor);
    if (valor === '' || valor === null || valor === undefined || !Number.isFinite(numero) || numero < 0) {
      throw new Error(`${campo} invalido`);
    }
    return numero;
  }
}

export { VendaAtivoService };
