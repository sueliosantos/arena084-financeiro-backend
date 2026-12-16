import { Request, Response } from 'express';
import { VendaAtivoService } from '../../services/vendaAtivo/VendaAtivoService';

class VendaAtivoController {
  async listar(req: Request, res: Response) {
    try {
      const ano = Number(req.query.ano) || undefined;
      return res.json(await new VendaAtivoService().listar(ano));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao listar vendas' });
    }
  }

  async criar(req: Request, res: Response) {
    try {
      return res.status(201).json(await new VendaAtivoService().criar(req.body));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao criar venda' });
    }
  }

  async atualizar(req: Request, res: Response) {
    try {
      return res.json(await new VendaAtivoService().atualizar({ id: Number(req.params.id), ...req.body }));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao atualizar venda' });
    }
  }

  async remover(req: Request, res: Response) {
    try {
      return res.json(await new VendaAtivoService().remover(Number(req.params.id)));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao remover venda' });
    }
  }

  async listarDividendos(_req: Request, res: Response) {
    try {
      return res.json(await new VendaAtivoService().listarDividendos());
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao listar dividendos' });
    }
  }

  async salvarDividendo(req: Request, res: Response) {
    try {
      return res.json(await new VendaAtivoService().salvarDividendo(String(req.params.ativo), req.body?.valor));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao salvar dividendos' });
    }
  }

  async importar(req: Request, res: Response) {
    try {
      return res.status(201).json(await new VendaAtivoService().importar(req.body?.vendas));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao importar vendas' });
    }
  }
}

export { VendaAtivoController };
