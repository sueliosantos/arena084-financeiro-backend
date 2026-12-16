import express, { Router } from 'express';
import { CategoriaController } from './controllers/categoria/CategoriaController';
import { DataImportanteController } from './controllers/dataImportante/DataImportanteController';
import { LancamentoController } from './controllers/lancamento/LancamentoController';
import { ListaCompraController } from './controllers/listaCompra/ListaCompraController';
import { RecorrenteController } from './controllers/recorrente/RecorrenteController';
import { ResumoController } from './controllers/resumo/ResumoController';
import { SubcategoriaController } from './controllers/subcategoria/SubcategoriaController';
import { AuthUserController } from './controllers/user/AuthUserController';
import { UserController } from './controllers/user/UserController';
import { VendaAtivoController } from './controllers/vendaAtivo/VendaAtivoController';
import { isAuthenticated } from './middlewares/isAuthenticated';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

router.post('/users', new UserController().criar);
router.post('/session', new AuthUserController().handle);
router.get('/me', isAuthenticated, new UserController().detalhe);

router.get('/categorias', isAuthenticated, new CategoriaController().listar);
router.post('/categorias', isAuthenticated, new CategoriaController().criar);
router.put('/categorias/:id', isAuthenticated, new CategoriaController().atualizar);
router.delete('/categorias/:id', isAuthenticated, new CategoriaController().remover);

router.get('/subcategorias', isAuthenticated, new SubcategoriaController().listar);
router.post('/subcategorias', isAuthenticated, new SubcategoriaController().criar);
router.put('/subcategorias/:id', isAuthenticated, new SubcategoriaController().atualizar);
router.delete('/subcategorias/:id', isAuthenticated, new SubcategoriaController().remover);

router.get('/lista-compras', isAuthenticated, new ListaCompraController().listar);
router.post('/lista-compras', isAuthenticated, new ListaCompraController().criar);
router.put('/lista-compras/:id', isAuthenticated, new ListaCompraController().atualizar);
router.delete('/lista-compras/realizado', isAuthenticated, new ListaCompraController().realizar);
router.delete('/lista-compras/:id', isAuthenticated, new ListaCompraController().remover);

router.get('/datas-importantes', isAuthenticated, new DataImportanteController().listar);
router.post('/datas-importantes', isAuthenticated, new DataImportanteController().criar);
router.put('/datas-importantes/:id', isAuthenticated, new DataImportanteController().atualizar);
router.delete('/datas-importantes/:id', isAuthenticated, new DataImportanteController().remover);

router.get('/lancamentos', isAuthenticated, new LancamentoController().listar);
router.post('/lancamentos', isAuthenticated, new LancamentoController().criar);
router.post('/lancamentos/voz', isAuthenticated, express.raw({ type: 'audio/*', limit: '10mb' }), new LancamentoController().interpretarVoz);
router.post('/lancamentos/recorrente-mensal', isAuthenticated, new LancamentoController().materializarRecorrente);
router.put('/lancamentos/:id', isAuthenticated, new LancamentoController().atualizar);
router.delete('/lancamentos/:id', isAuthenticated, new LancamentoController().remover);

router.get('/recorrentes', isAuthenticated, new RecorrenteController().listar);
router.post('/recorrentes', isAuthenticated, new RecorrenteController().criar);
router.put('/recorrentes/:id', isAuthenticated, new RecorrenteController().atualizar);
router.delete('/recorrentes/:id', isAuthenticated, new RecorrenteController().remover);

router.get('/vendas-ativos', isAuthenticated, new VendaAtivoController().listar);
router.get('/vendas-ativos/dividendos', isAuthenticated, new VendaAtivoController().listarDividendos);
router.put('/vendas-ativos/dividendos/:ativo', isAuthenticated, new VendaAtivoController().salvarDividendo);
router.post('/vendas-ativos', isAuthenticated, new VendaAtivoController().criar);
router.post('/vendas-ativos/importar', isAuthenticated, new VendaAtivoController().importar);
router.put('/vendas-ativos/:id', isAuthenticated, new VendaAtivoController().atualizar);
router.delete('/vendas-ativos/:id', isAuthenticated, new VendaAtivoController().remover);

router.get('/resumo', isAuthenticated, new ResumoController().anual);

export { router };
