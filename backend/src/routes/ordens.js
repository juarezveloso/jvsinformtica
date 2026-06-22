const router = require('express').Router();
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

function gerarNumeroOS(db) {
  const ano = new Date().getFullYear();
  const ultima = db.prepare(`
    SELECT numero FROM ordens_servico WHERE numero LIKE ? ORDER BY id DESC LIMIT 1
  `).get(`OS-${ano}-%`);

  if (!ultima) return `OS-${ano}-001`;
  const seq = parseInt(ultima.numero.split('-')[2]) + 1;
  return `OS-${ano}-${String(seq).padStart(3, '0')}`;
}

router.get('/', (req, res) => {
  const db = getDb();
  const { status, prioridade, tipo, tecnico_id, page = 1, limit = 20 } = req.query;

  let where = [];
  let params = [];

  if (status) { where.push('os.status = ?'); params.push(status); }
  if (prioridade) { where.push('os.prioridade = ?'); params.push(prioridade); }
  if (tipo) { where.push('os.tipo = ?'); params.push(tipo); }
  if (tecnico_id) { where.push('os.tecnico_id = ?'); params.push(tecnico_id); }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const ordens = db.prepare(`
    SELECT os.*,
      e.nome as equipamento_nome, e.codigo as equipamento_codigo, e.localizacao,
      s.nome as solicitante_nome,
      t.nome as tecnico_nome
    FROM ordens_servico os
    LEFT JOIN equipamentos e ON os.equipamento_id = e.id
    LEFT JOIN usuarios s ON os.solicitante_id = s.id
    LEFT JOIN usuarios t ON os.tecnico_id = t.id
    ${whereClause}
    ORDER BY os.criado_em DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  const total = db.prepare(`SELECT COUNT(*) as count FROM ordens_servico os ${whereClause}`).get(...params);

  res.json({ ordens, total: total.count, page: parseInt(page), limit: parseInt(limit) });
});

router.get('/dashboard', (req, res) => {
  const db = getDb();
  const stats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'aberta' THEN 1 ELSE 0 END) as abertas,
      SUM(CASE WHEN status = 'em_andamento' THEN 1 ELSE 0 END) as em_andamento,
      SUM(CASE WHEN status = 'concluida' THEN 1 ELSE 0 END) as concluidas,
      SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END) as canceladas,
      SUM(CASE WHEN prioridade = 'urgente' AND status NOT IN ('concluida','cancelada') THEN 1 ELSE 0 END) as urgentes
    FROM ordens_servico
  `).get();

  const recentes = db.prepare(`
    SELECT os.*, e.nome as equipamento_nome, t.nome as tecnico_nome
    FROM ordens_servico os
    LEFT JOIN equipamentos e ON os.equipamento_id = e.id
    LEFT JOIN usuarios t ON os.tecnico_id = t.id
    ORDER BY os.criado_em DESC LIMIT 5
  `).all();

  res.json({ stats, recentes });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const os = db.prepare(`
    SELECT os.*,
      e.nome as equipamento_nome, e.codigo as equipamento_codigo, e.localizacao, e.fabricante, e.modelo,
      s.nome as solicitante_nome, s.email as solicitante_email,
      t.nome as tecnico_nome, t.email as tecnico_email
    FROM ordens_servico os
    LEFT JOIN equipamentos e ON os.equipamento_id = e.id
    LEFT JOIN usuarios s ON os.solicitante_id = s.id
    LEFT JOIN usuarios t ON os.tecnico_id = t.id
    WHERE os.id = ?
  `).get(req.params.id);

  if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada.' });

  const historico = db.prepare(`
    SELECT h.*, u.nome as usuario_nome
    FROM historico_os h
    JOIN usuarios u ON h.usuario_id = u.id
    WHERE h.os_id = ?
    ORDER BY h.criado_em DESC
  `).all(req.params.id);

  res.json({ ...os, historico });
});

router.post('/', (req, res) => {
  const db = getDb();
  const { titulo, descricao, tipo, prioridade, equipamento_id, tecnico_id, data_prevista, observacoes } = req.body;

  if (!titulo || !descricao) {
    return res.status(400).json({ error: 'Título e descrição são obrigatórios.' });
  }

  const numero = gerarNumeroOS(db);

  const result = db.prepare(`
    INSERT INTO ordens_servico (numero, titulo, descricao, tipo, prioridade, equipamento_id, solicitante_id, tecnico_id, data_prevista, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(numero, titulo, descricao, tipo || 'corretiva', prioridade || 'media', equipamento_id || null, req.usuario.id, tecnico_id || null, data_prevista || null, observacoes || null);

  db.prepare(`
    INSERT INTO historico_os (os_id, usuario_id, acao, descricao)
    VALUES (?, ?, 'criacao', 'Ordem de serviço criada.')
  `).run(result.lastInsertRowid, req.usuario.id);

  const os = db.prepare('SELECT * FROM ordens_servico WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(os);
});

router.put('/:id', (req, res) => {
  const db = getDb();
  const { titulo, descricao, tipo, prioridade, status, equipamento_id, tecnico_id, data_prevista, data_inicio, data_conclusao, observacoes } = req.body;

  const os = db.prepare('SELECT * FROM ordens_servico WHERE id = ?').get(req.params.id);
  if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada.' });

  const statusAnterior = os.status;

  db.prepare(`
    UPDATE ordens_servico SET
      titulo = COALESCE(?, titulo),
      descricao = COALESCE(?, descricao),
      tipo = COALESCE(?, tipo),
      prioridade = COALESCE(?, prioridade),
      status = COALESCE(?, status),
      equipamento_id = COALESCE(?, equipamento_id),
      tecnico_id = COALESCE(?, tecnico_id),
      data_prevista = COALESCE(?, data_prevista),
      data_inicio = COALESCE(?, data_inicio),
      data_conclusao = COALESCE(?, data_conclusao),
      observacoes = COALESCE(?, observacoes),
      atualizado_em = datetime('now')
    WHERE id = ?
  `).run(titulo, descricao, tipo, prioridade, status, equipamento_id, tecnico_id, data_prevista, data_inicio, data_conclusao, observacoes, req.params.id);

  if (status && status !== statusAnterior) {
    db.prepare(`
      INSERT INTO historico_os (os_id, usuario_id, acao, descricao)
      VALUES (?, ?, 'status', ?)
    `).run(req.params.id, req.usuario.id, `Status alterado de "${statusAnterior}" para "${status}".`);
  } else {
    db.prepare(`
      INSERT INTO historico_os (os_id, usuario_id, acao, descricao)
      VALUES (?, ?, 'atualizacao', 'Ordem de serviço atualizada.')
    `).run(req.params.id, req.usuario.id);
  }

  const osAtualizada = db.prepare('SELECT * FROM ordens_servico WHERE id = ?').get(req.params.id);
  res.json(osAtualizada);
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const os = db.prepare('SELECT * FROM ordens_servico WHERE id = ?').get(req.params.id);
  if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada.' });

  db.prepare('UPDATE ordens_servico SET status = ? WHERE id = ?').run('cancelada', req.params.id);
  db.prepare(`
    INSERT INTO historico_os (os_id, usuario_id, acao, descricao)
    VALUES (?, ?, 'cancelamento', 'Ordem de serviço cancelada.')
  `).run(req.params.id, req.usuario.id);

  res.json({ message: 'Ordem de serviço cancelada.' });
});

module.exports = router;
