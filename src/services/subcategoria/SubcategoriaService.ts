import prismaClient from '../../prisma';

const limparNome = (nome: any) => String(nome ?? '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR');

/**
 * Subcategoria livre: nao depende da categoria. No lancamento vem pelo nome;
 * se ainda nao existir, e criada na hora. Vazio/null tira a subcategoria.
 */
export async function resolverSubcategoriaId(nome: any): Promise<number | null> {
  const nomeLimpo = limparNome(nome);
  if (!nomeLimpo) return null;
  const sub = await prismaClient.subcategoria.upsert({
    where: { nome: nomeLimpo },
    update: {},
    create: { nome: nomeLimpo }
  });
  return sub.id;
}

class SubcategoriaService {
  async listar() {
    const itens = await prismaClient.subcategoria.findMany({
      include: { _count: { select: { lancamentos: true } } }
    });
    return itens
      .map(({ _count, ...sub }) => ({ ...sub, lancamentos: _count.lancamentos }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
  }

  async criar({ nome }: { nome: string }) {
    const nomeLimpo = limparNome(nome);
    if (!nomeLimpo) throw new Error('Nome obrigatório');
    const existente = await prismaClient.subcategoria.findUnique({ where: { nome: nomeLimpo } });
    if (existente) throw new Error('Essa subcategoria já existe');
    return prismaClient.subcategoria.create({ data: { nome: nomeLimpo } });
  }

  async atualizar({ id, nome }: { id: number; nome?: string }) {
    if (!id) throw new Error('Subcategoria inválida');
    const nomeLimpo = limparNome(nome);
    if (!nomeLimpo) throw new Error('Nome obrigatório');
    const existente = await prismaClient.subcategoria.findUnique({ where: { nome: nomeLimpo } });
    if (existente && existente.id !== id) throw new Error('Já existe outra subcategoria com esse nome');
    return prismaClient.subcategoria.update({ where: { id }, data: { nome: nomeLimpo } });
  }

  /** Os lançamentos dela continuam, só ficam sem subcategoria. */
  async remover(id: number) {
    if (!id) throw new Error('Subcategoria inválida');
    await prismaClient.subcategoria.delete({ where: { id } });
    return { deleted: true };
  }
}

export { SubcategoriaService };
