const router = require('express').Router();
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', (req, res) => {
  const db = getDb();
  const { ativo = 1 } = req.query;
  const equipamentos = db.prepare('SELECT * FROM equipamentos WHERE ativo = ? ORDER BY nome').all(parseInt(ativo));
  res.json(equipamentos);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const equip = db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(req.params.id);
  if (!equip) return res.status(404).json({ error: 'Equipamento não encontrado.' });
  res.json(equip);
});

router.post('/', (req, res) => {
  const db = getDb();
  const { codigo, nome, tipo, localizacao, fabricante, modelo, numero_serie, data_instalacao } = req.body;
  if (!codigo || !nome || !tipo || !localizacao) {
    return res.status(400).json({ error: 'Código, nome, tipo e localização são obrigatórios.' });
  }

  const result = db.prepare(`
    INSERT INTO equipamentos (codigo, nome, tipo, localizacao, fabricante, modelo, numero_serie, data_instalacao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(codigo, nome, tipo, localizacao, fabricante || null, modelo || null, numero_serie || null, data_instalacao || null);

  const equip = db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(equip);
});

router.put('/:id', (req, res) => {
  const db = getDb();
  const { nome, tipo, localizacao, fabricante, modelo, numero_serie, data_instalacao, ativo } = req.body;
  const equip = db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(req.params.id);
  if (!equip) return res.status(404).json({ error: 'Equipamento não encontrado.' });

  db.prepare(`
    UPDATE equipamentos SET
      nome = COALESCE(?, nome),
      tipo = COALESCE(?, tipo),
      localizacao = COALESCE(?, localizacao),
      fabricante = COALESCE(?, fabricante),
      modelo = COALESCE(?, modelo),
      numero_serie = COALESCE(?, numero_serie),
      data_instalacao = COALESCE(?, data_instalacao),
      ativo = COALESCE(?, ativo)
    WHERE id = ?
  `).run(nome, tipo, localizacao, fabricante, modelo, numero_serie, data_instalacao, ativo, req.params.id);

  res.json(db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(req.params.id));
});

module.exports = router;
