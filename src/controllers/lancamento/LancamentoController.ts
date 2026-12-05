import { Request, Response } from 'express';
import { LancamentoService } from '../../services/lancamento/LancamentoService';
import { LancamentoVozService } from '../../services/lancamento/LancamentoVozService';

class LancamentoController {
  async listar(req: Request, res: Response) {
    try {
      const service = new LancamentoService();
      const filtros = { tipo: req.query.tipo as string, status: req.query.status as string };
      if (req.query.desde === 'inicio') {
        // mes/ano aqui e o ultimo mes do periodo (o primeiro vem do banco).
        return res.json(await service.listarDesdeInicio(req.query.mes as string, req.query.ano as string, filtros));
      }
      return res.json(await service.listarPorMes(req.query.mes as string, req.query.ano as string, filtros));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao listar lançamentos' });
    }
  }

  async criar(req: Request, res: Response) {
    try {
      const service = new LancamentoService();
      return res.status(201).json(await service.criar(req.body));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao criar lançamento' });
    }
  }

  async atualizar(req: Request, res: Response) {
    try {
      const service = new LancamentoService();
      return res.json(await service.atualizar(Number(req.params.id), req.body));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao atualizar lançamento' });
    }
  }

  async materializarRecorrente(req: Request, res: Response) {
    try {
      const service = new LancamentoService();
      return res.status(201).json(await service.materializarRecorrente(req.body));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao atualizar recorrente do mês' });
    }
  }

  async interpretarVoz(req: Request, res: Response) {
    try {
      const service = new LancamentoVozService();
      return res.json(await service.interpretar(req.body, String(req.headers['content-type'] || '')));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao interpretar o áudio' });
    }
  }

  async remover(req: Request, res: Response) {
    try {
      const service = new LancamentoService();
      return res.json(await service.remover(Number(req.params.id)));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao remover lançamento' });
    }
  }
}

export { LancamentoController };
