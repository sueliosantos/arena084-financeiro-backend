import { Request, Response } from 'express';
import { SubcategoriaService } from '../../services/subcategoria/SubcategoriaService';

class SubcategoriaController {
  async listar(_req: Request, res: Response) {
    try {
      return res.json(await new SubcategoriaService().listar());
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao listar subcategorias' });
    }
  }

  async criar(req: Request, res: Response) {
    try {
      return res.status(201).json(await new SubcategoriaService().criar({ nome: req.body?.nome }));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao criar subcategoria' });
    }
  }

  async atualizar(req: Request, res: Response) {
    try {
      return res.json(await new SubcategoriaService().atualizar({ id: Number(req.params.id), nome: req.body?.nome }));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao atualizar subcategoria' });
    }
  }

  async remover(req: Request, res: Response) {
    try {
      return res.json(await new SubcategoriaService().remover(Number(req.params.id)));
    } catch (error: any) {
      return res.status(400).json({ error: error?.message || 'Erro ao remover subcategoria' });
    }
  }
}

export { SubcategoriaController };
