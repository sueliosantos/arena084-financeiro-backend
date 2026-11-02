import { Request, Response } from 'express';
import { DataImportanteService } from '../../services/dataImportante/DataImportanteService';

class DataImportanteController {
  async listar(_req: Request, res: Response) {
    try {
      return res.json(await new DataImportanteService().listar());
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao listar datas importantes' });
    }
  }

  async criar(req: Request, res: Response) {
    try {
      return res.status(201).json(await new DataImportanteService().criar(req.body));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao criar data importante' });
    }
  }

  async atualizar(req: Request, res: Response) {
    try {
      return res.json(await new DataImportanteService().atualizar({ id: Number(req.params.id), ...req.body }));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao atualizar data importante' });
    }
  }

  async remover(req: Request, res: Response) {
    try {
      return res.json(await new DataImportanteService().remover(Number(req.params.id)));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao remover data importante' });
    }
  }
}

export { DataImportanteController };
