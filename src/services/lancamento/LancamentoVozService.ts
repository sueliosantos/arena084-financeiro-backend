import { File as NodeFile } from 'node:buffer';
import OpenAI, { toFile } from 'openai';
import prismaClient from '../../prisma';

// Node 18 não expõe File como global; o SDK da OpenAI exige para uploads.
if (typeof (globalThis as any).File === 'undefined') {
  (globalThis as any).File = NodeFile;
}

type InterpretacaoVoz = {
  transcricao: string;
  tipo: 'RECEITA' | 'DESPESA';
  descricao: string;
  valor: number | null;
  categoriaId: number | null;
  data: string;
  status: 'PAGO' | 'PENDENTE';
};

const extensoes: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-m4a': 'm4a'
};

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['tipo', 'descricao', 'valor', 'categoriaId', 'data', 'status'],
  properties: {
    tipo: { type: 'string', enum: ['RECEITA', 'DESPESA'] },
    descricao: { type: 'string' },
    valor: { type: ['number', 'null'] },
    categoriaId: { type: ['integer', 'null'] },
    data: { type: 'string', description: 'Data no formato YYYY-MM-DD' },
    status: { type: 'string', enum: ['PAGO', 'PENDENTE'] }
  }
};

function criarCliente() {
  const apiKey = String(process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) throw new Error('OPENAI_API_KEY não configurada no servidor.');

  const base = String(process.env.OPENAI_API_BASE_URL || 'https://api.openai.com').replace(/\/+$/, '');
  return new OpenAI({ apiKey, baseURL: base.endsWith('/v1') ? base : `${base}/v1` });
}

function hojeSaoPaulo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

class LancamentoVozService {
  async interpretar(audio: Buffer, contentType: string): Promise<InterpretacaoVoz> {
    if (!audio?.length) throw new Error('Nenhum áudio recebido.');

    const openai = criarCliente();
    const mimeType = String(contentType || 'audio/webm').split(';')[0].trim();
    const extensao = extensoes[mimeType] || 'webm';

    const categorias = await prismaClient.categoria.findMany({ select: { id: true, nome: true, tipo: true } });
    const hoje = hojeSaoPaulo();

    const transcricao = await openai.audio.transcriptions.create({
      file: await toFile(audio, `audio.${extensao}`, { type: mimeType }),
      model: process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-transcribe',
      language: 'pt',
      prompt:
        'Lançamento financeiro falado em português do Brasil, com descrição, valor em reais e categoria. ' +
        `Formato: descrição, valor, categoria. Ex.: "restaurante 100 viagem", "receita salário 2000 salário". Categorias: ${categorias.map((cat) => cat.nome).join(', ')}.`
    });
    const texto = String(transcricao.text || '').trim();
    if (!texto || !/[a-zà-ú0-9]/i.test(texto) || /[Ѐ-ӿ؀-ۿ぀-ヿ一-鿿]/.test(texto)) {
      throw new Error('Não consegui entender o áudio. Fale perto do microfone e tente de novo.');
    }

    // Só é receita se a pessoa falar "receita"; caso contrário, despesa.
    const tipo: InterpretacaoVoz['tipo'] = /\breceitas?\b/i.test(texto) ? 'RECEITA' : 'DESPESA';

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'lancamento', strict: true, schema }
      },
      messages: [
        {
          role: 'system',
          content: [
            'Você extrai um lançamento financeiro de uma frase falada em português do Brasil.',
            'Formato mais comum: DESCRIÇÃO, VALOR, CATEGORIA (ex.: "restaurante 100 viagem" = descrição Restaurante, valor 100, categoria Viagem). Frases livres também podem aparecer.',
            `- tipo: já definido como ${tipo}. Sempre devolva ${tipo}.`,
            '- valor: número em reais (ex.: "oitenta e cinco e cinquenta" = 85.5). Use null se não houver valor.',
            '- descricao: curta, sem o valor e sem a categoria (ex.: "Luz", "Mercado").',
            '- categoriaId: id de uma das categorias listadas, do mesmo tipo do lançamento. Use null se nenhuma combinar.',
            `- data: hoje é ${hoje}. Converta datas relativas ("ontem", "dia 5") para YYYY-MM-DD. Padrão: hoje.`,
            '- status: PENDENTE se falar "a pagar", "vou pagar", "pendente"; senão PAGO.',
            `Categorias: ${JSON.stringify(categorias.filter((cat) => cat.tipo === tipo))}`
          ].join('\n')
        },
        { role: 'user', content: texto }
      ]
    });

    const conteudo = completion.choices[0]?.message?.content || '{}';
    const resultado = JSON.parse(conteudo);

    const categoria = categorias.find((cat) => cat.id === resultado.categoriaId && cat.tipo === tipo);
    const valor = Number(resultado.valor);
    const descricao = String(resultado.descricao ?? '').trim();

    return {
      transcricao: texto,
      tipo,
      descricao: descricao && descricao.toLowerCase() !== 'null' ? descricao : categoria?.nome || '',
      valor: Number.isFinite(valor) && valor > 0 ? Math.round(valor * 100) / 100 : null,
      categoriaId: categoria ? categoria.id : null,
      data: /^\d{4}-\d{2}-\d{2}$/.test(resultado.data) ? resultado.data : hoje,
      status: resultado.status === 'PENDENTE' ? 'PENDENTE' : 'PAGO'
    };
  }
}

export { LancamentoVozService };
