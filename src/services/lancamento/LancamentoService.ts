import prismaClient from '../../prisma';
import { monthRange } from '../../utils/date';
import { decimalFields, normalizeDate } from '../../utils/normalizers';
import { recorrenteValidoNoMes, simularRecorrente } from '../../utils/recorrencia';
import { parseWhatsAppMessage } from '../../utils/whatsappParser';
import { resolverSubcategoriaId } from '../subcategoria/SubcategoriaService';

const INCLUDE_LANCAMENTO = { categoria: true, subcategoria: true } as const;

type ListarLancamentoFiltros = {
  tipo?: string;
  status?: string;
};

async function validarCategoriaId(categoriaId: any) {
  const id = Number(categoriaId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Escolha uma categoria antes de salvar o lanÃ§amento.');
  }

  const categoria = await prismaClient.categoria.findUnique({ where: { id } });
  if (!categoria) {
    throw new Error('Categoria nÃ£o encontrada. Escolha uma categoria vÃ¡lida.');
  }

  return id;
}

class LancamentoService {
  async listarPorMes(mes: number | string, ano: number | string, filtros: ListarLancamentoFiltros = {}) {
    const { inicio, fim, month, year } = monthRange(mes, ano);
    const tipo = filtros.tipo === 'RECEITA' || filtros.tipo === 'DESPESA' ? filtros.tipo : undefined;
    const status = filtros.status === 'PAGO' || filtros.status === 'PENDENTE' ? filtros.status : undefined;
    const where: any = {
      data: { gte: inicio, lt: fim },
      ...(tipo ? { tipo } : {}),
      ...(status ? { status } : {})
    };
    const recorrenteWhere: any = {
      ativo: true,
      dataInicio: { lt: fim },
      OR: [{ dataFim: null }, { dataFim: { gte: inicio } }],
      ...(tipo ? { tipo } : {})
    };

    const [lancamentos, recorrentes, recorrentesMaterializados] = await Promise.all([
      prismaClient.lancamento.findMany({
        where,
        include: INCLUDE_LANCAMENTO,
        orderBy: [{ data: 'desc' }, { criadoEm: 'desc' }, { id: 'desc' }]
      }),
      prismaClient.recorrente.findMany({
        where: recorrenteWhere,
        include: { categoria: true },
        orderBy: { descricao: 'asc' }
      }),
      prismaClient.lancamento.findMany({
        where: {
          data: { gte: inicio, lt: fim },
          recorrenteId: { not: null },
          ...(tipo ? { tipo } : {})
        },
        select: { recorrenteId: true }
      })
    ]);

    const materializados = new Set(recorrentesMaterializados.map((item) => item.recorrenteId));
    const simulados = recorrentes
      .filter((item) => recorrenteValidoNoMes(item, year, month))
      .map((item) => simularRecorrente(item, year, month))
      .filter((item) => !status || item.status === status)
      .filter((item) => !materializados.has(item.recorrenteId));
    const reais = lancamentos.map(decimalFields);

    return [...simulados, ...reais].sort((a: any, b: any) => {
      const porData = timestamp(b.data) - timestamp(a.data);
      if (porData !== 0) return porData;
      const porCriacao = timestamp(b.criadoEm) - timestamp(a.criadoEm);
      if (porCriacao !== 0) return porCriacao;
      const idA = Number(a.id);
      const idB = Number(b.id);
      if (Number.isFinite(idA) && Number.isFinite(idB)) return idB - idA;
      if (Number.isFinite(idA) !== Number.isFinite(idB)) return Number.isFinite(idB) ? 1 : -1;
      return 0;
    });
  }

  /** Relatorio "desde o inicio": todos os meses do primeiro lancamento (ou recorrente) ate o mes informado. */
  async listarDesdeInicio(ateMes: number | string, ateAno: number | string, filtros: ListarLancamentoFiltros = {}) {
    const { month: fimMes, year: fimAno } = monthRange(ateMes, ateAno);
    const [primeiro, primeiroRecorrente] = await Promise.all([
      prismaClient.lancamento.findFirst({ orderBy: { data: 'asc' }, select: { data: true } }),
      prismaClient.recorrente.findFirst({ where: { ativo: true }, orderBy: { dataInicio: 'asc' }, select: { dataInicio: true } })
    ]);
    const datas = [primeiro?.data, primeiroRecorrente?.dataInicio].filter(Boolean) as Date[];
    if (!datas.length) return [];
    const inicio = new Date(Math.min(...datas.map((d) => d.getTime())));

    const meses: Array<{ mes: number; ano: number }> = [];
    let mes = inicio.getUTCMonth() + 1;
    let ano = inicio.getUTCFullYear();
    while (ano < fimAno || (ano === fimAno && mes <= fimMes)) {
      meses.push({ mes, ano });
      if (++mes > 12) {
        mes = 1;
        ano++;
      }
      if (meses.length > 600) break; // trava de seguranca (50 anos)
    }

    // Poucos meses por vez para nao abrir conexoes demais no banco.
    const resultado: any[] = [];
    for (let i = 0; i < meses.length; i += 6) {
      const lote = await Promise.all(meses.slice(i, i + 6).map((m) => this.listarPorMes(m.mes, m.ano, filtros)));
      for (const itens of lote) resultado.push(...itens);
    }
    return resultado;
  }

  async criar(data: any) {
    if (data.mensagem) return this.criarWhatsApp(data.mensagem);

    const categoriaId = await validarCategoriaId(data.categoriaId);
    const subcategoriaId = await resolverSubcategoriaId(data.subcategoria);

    const lancamento = await prismaClient.lancamento.create({
      data: {
        tipo: data.tipo,
        valor: Number(data.valor),
        descricao: String(data.descricao || '').trim(),
        observacao: data.observacao ? String(data.observacao).trim() : null,
        data: normalizeDate(data.data),
        status: data.status || 'PENDENTE',
        contabiliza: data.contabiliza ?? true,
        categoriaId,
        subcategoriaId,
        origem: data.origem || 'MANUAL'
      },
      include: INCLUDE_LANCAMENTO
    });

    return decimalFields(lancamento);
  }

  async criarWhatsApp(mensagem: string) {
    const parsed = parseWhatsAppMessage(mensagem);
    const categoria = await prismaClient.categoria.upsert({
      where: { nome_tipo: { nome: parsed.categoriaNome, tipo: parsed.tipo as any } },
      update: {},
      create: { nome: parsed.categoriaNome, tipo: parsed.tipo as any }
    });

    const lancamento = await prismaClient.lancamento.create({
      data: {
        tipo: parsed.tipo as any,
        valor: parsed.valor,
        descricao: parsed.descricao,
        observacao: null,
        data: parsed.data,
        status: parsed.status as any,
        contabiliza: true,
        categoriaId: categoria.id,
        origem: 'WHATSAPP'
      },
      include: INCLUDE_LANCAMENTO
    });

    return decimalFields(lancamento);
  }

  async atualizar(id: number, payload: any) {
    if (!id) throw new Error('Lançamento inválido');

    const data: any = {};
    for (const field of ['tipo', 'descricao', 'status', 'origem', 'observacao', 'contabiliza']) {
      if (payload[field] !== undefined) data[field] = payload[field];
    }
    if (payload.valor !== undefined) data.valor = Number(payload.valor);
    if (payload.data !== undefined) data.data = normalizeDate(payload.data);
    if (payload.categoriaId !== undefined) data.categoriaId = await validarCategoriaId(payload.categoriaId);
    // Subcategoria (opcional) vem pelo nome; so mexe se o campo vier.
    if (payload.subcategoria !== undefined) data.subcategoriaId = await resolverSubcategoriaId(payload.subcategoria);

    const lancamento = await prismaClient.lancamento.update({
      where: { id },
      data,
      include: INCLUDE_LANCAMENTO
    });

    return decimalFields(lancamento);
  }

  async remover(id: number) {
    if (!id) throw new Error('Lançamento inválido');
    await prismaClient.lancamento.delete({ where: { id } });
    return { deleted: true };
  }

  async materializarRecorrente(payload: any) {
    const recorrenteId = Number(payload.recorrenteId);
    const mes = Number(payload.mes);
    const ano = Number(payload.ano);
    if (!recorrenteId) throw new Error('Recorrente inválido');

    const { month, year } = monthRange(mes, ano);
    const recorrente = await prismaClient.recorrente.findUnique({
      where: { id: recorrenteId },
      include: { categoria: true }
    });

    if (!recorrente || !recorrenteValidoNoMes(recorrente, year, month)) {
      throw new Error('Recorrente não encontrado para este mês');
    }

    const simulado = simularRecorrente(recorrente, year, month);
    const dataReferencia = normalizeDate(payload.data || simulado.data);
    const categoriaId = payload.categoriaId !== undefined ? await validarCategoriaId(payload.categoriaId) : recorrente.categoriaId;
    const subcategoriaId = payload.subcategoria !== undefined ? await resolverSubcategoriaId(payload.subcategoria) : undefined;

    const lancamento = await prismaClient.lancamento.upsert({
      where: {
        recorrenteId_data: {
          recorrenteId,
          data: dataReferencia
        }
      },
      create: {
        tipo: payload.tipo || recorrente.tipo,
        valor: payload.valor !== undefined ? Number(payload.valor) : recorrente.valor,
        descricao: payload.descricao !== undefined ? String(payload.descricao).trim() : recorrente.descricao,
        observacao: payload.observacao ? String(payload.observacao).trim() : null,
        data: dataReferencia,
        status: payload.status || 'PENDENTE',
        contabiliza: payload.contabiliza ?? true,
        categoriaId,
        subcategoriaId: subcategoriaId ?? null,
        recorrenteId,
        origem: 'RECORRENTE'
      },
      update: {
        tipo: payload.tipo,
        descricao: payload.descricao !== undefined ? String(payload.descricao).trim() : undefined,
        status: payload.status,
        valor: payload.valor !== undefined ? Number(payload.valor) : undefined,
        data: payload.data !== undefined ? dataReferencia : undefined,
        categoriaId: payload.categoriaId !== undefined ? categoriaId : undefined,
        subcategoriaId,
        contabiliza: payload.contabiliza,
        observacao: payload.observacao !== undefined ? String(payload.observacao || '').trim() || null : undefined
      },
      include: INCLUDE_LANCAMENTO
    });

    return decimalFields(lancamento);
  }
}

function timestamp(value: any) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export { LancamentoService };
