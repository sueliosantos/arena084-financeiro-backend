import prismaClient from '../../prisma';

type DataImportanteData = {
  data?: string;
  descricao?: string;
  observacao?: string | null;
};

class DataImportanteService {
  async listar() {
    return prismaClient.dataImportante.findMany({ orderBy: [{ data: 'desc' }, { id: 'desc' }] });
  }

  async criar(registro: DataImportanteData) {
    return prismaClient.dataImportante.create({ data: this.validar(registro) });
  }

  async atualizar({ id, ...registro }: DataImportanteData & { id: number }) {
    if (!id) throw new Error('Registro invalido');
    return prismaClient.dataImportante.update({ where: { id }, data: this.validar(registro) });
  }

  async remover(id: number) {
    if (!id) throw new Error('Registro invalido');
    await prismaClient.dataImportante.delete({ where: { id } });
    return { deleted: true };
  }

  private validar({ data, descricao, observacao }: DataImportanteData) {
    const dataRegistro = new Date(`${String(data ?? '').slice(0, 10)}T00:00:00.000Z`);
    if (Number.isNaN(dataRegistro.getTime())) throw new Error('Data invalida');
    const descricaoLimpa = descricao?.trim().toUpperCase();
    if (!descricaoLimpa) throw new Error('Descricao obrigatoria');

    return {
      data: dataRegistro,
      descricao: descricaoLimpa,
      observacao: observacao?.trim() ? observacao.trim().toUpperCase() : null
    };
  }
}

export { DataImportanteService };
