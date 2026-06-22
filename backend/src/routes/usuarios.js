const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { authMiddleware, adminOnly } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', (req, res) => {
  const db = getDb();
  const { perfil } = req.query;
  let query = 'SELECT id, nome, email, perfil, ativo, criado_em FROM usuarios';
  const params = [];
  if (perfil) { query += ' WHERE perfil = ?'; params.push(perfil); }
  query += ' ORDER BY nome';
  res.json(db.prepare(query).all(...params));
});

router.post('/', adminOnly, async (req, res) => {
  const db = getDb();
  const { nome, email, senha, perfil } = req.body;
  if (!nome || !email || !senha) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios.' });
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  try {
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)
    `).run(nome, email, senhaHash, perfil || 'tecnico');
    const usuario = db.prepare('SELECT id, nome, email, perfil, ativo FROM usuarios WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(usuario);
  } catch {
    res.status(409).json({ error: 'Email já cadastrado.' });
  }
});

router.put('/:id/senha', async (req, res) => {
  const db = getDb();
  if (req.usuario.id !== parseInt(req.params.id) && req.usuario.perfil !== 'admin') {
    return res.status(403).json({ error: 'Sem permissão.' });
  }
  const { senha } = req.body;
  if (!senha || senha.length < 6) {
    return res.status(400).json({ error: 'Senha deve ter no mínimo 6 caracteres.' });
  }
  const senhaHash = await bcrypt.hash(senha, 10);
  db.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(senhaHash, req.params.id);
  res.json({ message: 'Senha atualizada.' });
});

module.exports = router;
