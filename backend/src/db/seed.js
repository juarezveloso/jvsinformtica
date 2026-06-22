require('dotenv').config();
const bcrypt = require('bcryptjs');
const { getDb } = require('./database');

async function seed() {
  const db = getDb();

  const senhaHash = await bcrypt.hash('admin123', 10);

  const insertUsuario = db.prepare(`
    INSERT OR IGNORE INTO usuarios (nome, email, senha, perfil)
    VALUES (?, ?, ?, ?)
  `);

  insertUsuario.run('Administrador', 'admin@jvsinformatica.com.br', senhaHash, 'admin');
  insertUsuario.run('João Técnico', 'joao@jvsinformatica.com.br', senhaHash, 'tecnico');
  insertUsuario.run('Maria Solicitante', 'maria@jvsinformatica.com.br', senhaHash, 'solicitante');

  const insertEquip = db.prepare(`
    INSERT OR IGNORE INTO equipamentos (codigo, nome, tipo, localizacao, fabricante, modelo)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertEquip.run('EQ-001', 'Compressor de Ar', 'Mecânico', 'Galpão A', 'Schulz', 'CSL 20BR');
  insertEquip.run('EQ-002', 'Gerador Elétrico', 'Elétrico', 'Casa de Máquinas', 'Stemac', 'GE-250');
  insertEquip.run('EQ-003', 'Esteira Transportadora', 'Mecânico', 'Linha de Produção 1', 'Movemak', 'ET-500');
  insertEquip.run('EQ-004', 'Sistema de Climatização', 'Elétrico', 'Escritório', 'Carrier', 'HVA-30');

  const insertOS = db.prepare(`
    INSERT OR IGNORE INTO ordens_servico (numero, titulo, descricao, tipo, prioridade, status, equipamento_id, solicitante_id, tecnico_id, data_prevista)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertOS.run('OS-2024-001', 'Compressor sem pressão', 'Compressor não está atingindo pressão nominal de 8 bar.', 'corretiva', 'alta', 'em_andamento', 1, 3, 2, '2024-12-30');
  insertOS.run('OS-2024-002', 'Revisão anual do gerador', 'Manutenção preventiva conforme plano anual.', 'preventiva', 'media', 'aberta', 2, 1, 2, '2024-12-28');
  insertOS.run('OS-2024-003', 'Esteira parada', 'Esteira da linha 1 parou durante o turno. Motor aquecendo.', 'corretiva', 'urgente', 'aberta', 3, 3, null, '2024-12-22');
  insertOS.run('OS-2024-004', 'Ar condicionado fraco', 'Climatização do escritório não resfria adequadamente.', 'corretiva', 'baixa', 'concluida', 4, 3, 2, '2024-12-15');

  console.log('Seed concluído com sucesso.');
  console.log('Usuário admin: admin@jvsinformatica.com.br / admin123');
}

seed().catch(console.error);
