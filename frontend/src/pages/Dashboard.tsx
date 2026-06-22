import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { DashboardStats, OrdemServico } from '../types';
import { Badge } from '../components/Badge';
import { statusLabels, statusColors, prioridadeLabels, prioridadeColors, formatDate } from '../utils/format';
import { ClipboardList, AlertTriangle, Clock, CheckCircle, XCircle, PlusCircle } from 'lucide-react';

interface DashboardData {
  stats: DashboardStats;
  recentes: OrdemServico[];
}

function StatCard({ label, value, icon: Icon, color, to }: { label: string; value: number; icon: any; color: string; to: string }) {
  return (
    <Link to={to} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-800 mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={24} />
        </div>
      </div>
    </Link>
  );
}

export function Dashboard() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/ordens/dashboard')).data,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
          <p className="text-gray-500 text-sm mt-1">Visão geral das ordens de serviço</p>
        </div>
        <Link
          to="/ordens/nova"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <PlusCircle size={18} />
          Nova OS
        </Link>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total de OS"
          value={stats?.total || 0}
          icon={ClipboardList}
          color="bg-blue-50 text-blue-600"
          to="/ordens"
        />
        <StatCard
          label="Abertas"
          value={stats?.abertas || 0}
          icon={Clock}
          color="bg-yellow-50 text-yellow-600"
          to="/ordens?status=aberta"
        />
        <StatCard
          label="Em Andamento"
          value={stats?.em_andamento || 0}
          icon={AlertTriangle}
          color="bg-orange-50 text-orange-600"
          to="/ordens?status=em_andamento"
        />
        <StatCard
          label="Concluídas"
          value={stats?.concluidas || 0}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
          to="/ordens?status=concluida"
        />
      </div>

      {/* Urgentes alert */}
      {(stats?.urgentes || 0) > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={20} className="text-red-600 flex-shrink-0" />
          <p className="text-red-700 text-sm font-medium">
            {stats?.urgentes} ordem(ns) de serviço com prioridade <strong>urgente</strong> aguardando atenção.
          </p>
          <Link to="/ordens?prioridade=urgente" className="ml-auto text-red-600 hover:text-red-700 text-sm font-medium whitespace-nowrap">
            Ver agora →
          </Link>
        </div>
      )}

      {/* Recentes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Ordens Recentes</h3>
          <Link to="/ordens" className="text-sm text-blue-600 hover:text-blue-700 font-medium">Ver todas</Link>
        </div>
        <div className="divide-y divide-gray-50">
          {data?.recentes.length === 0 && (
            <div className="py-12 text-center text-gray-400 text-sm">
              Nenhuma ordem de serviço encontrada.
            </div>
          )}
          {data?.recentes.map((os) => (
            <Link key={os.id} to={`/ordens/${os.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-gray-400 font-mono">{os.numero}</span>
                  <Badge label={statusLabels[os.status]} colorClass={statusColors[os.status]} />
                  <Badge label={prioridadeLabels[os.prioridade]} colorClass={prioridadeColors[os.prioridade]} />
                </div>
                <p className="text-sm font-medium text-gray-800 truncate">{os.titulo}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {os.equipamento_nome || 'Sem equipamento'} · {os.tecnico_nome || 'Sem técnico'}
                </p>
              </div>
              <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(os.data_abertura)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
