export type Perfil = 'admin' | 'tecnico' | 'solicitante';
export type StatusOS = 'aberta' | 'em_andamento' | 'concluida' | 'cancelada';
export type PrioridadeOS = 'baixa' | 'media' | 'alta' | 'urgente';
export type TipoOS = 'corretiva' | 'preventiva' | 'preditiva' | 'melhoria';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  ativo?: number;
}

export interface Equipamento {
  id: number;
  codigo: string;
  nome: string;
  tipo: string;
  localizacao: string;
  fabricante?: string;
  modelo?: string;
  numero_serie?: string;
  data_instalacao?: string;
  ativo: number;
}

export interface OrdemServico {
  id: number;
  numero: string;
  titulo: string;
  descricao: string;
  tipo: TipoOS;
  prioridade: PrioridadeOS;
  status: StatusOS;
  equipamento_id?: number;
  equipamento_nome?: string;
  equipamento_codigo?: string;
  localizacao?: string;
  solicitante_id: number;
  solicitante_nome?: string;
  tecnico_id?: number;
  tecnico_nome?: string;
  data_abertura: string;
  data_prevista?: string;
  data_inicio?: string;
  data_conclusao?: string;
  observacoes?: string;
}

export interface HistoricoOS {
  id: number;
  os_id: number;
  usuario_id: number;
  usuario_nome: string;
  acao: string;
  descricao?: string;
  criado_em: string;
}

export interface DashboardStats {
  total: number;
  abertas: number;
  em_andamento: number;
  concluidas: number;
  canceladas: number;
  urgentes: number;
}
