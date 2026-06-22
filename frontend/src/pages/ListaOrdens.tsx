import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { OrdemServico } from '../types';
import { Badge } from '../components/Badge';
import { statusLabels, statusColors, prioridadeLabels, prioridadeColors, tipoLabels, formatDate } from '../utils/format';
import { PlusCircle, Search, Filter, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

const STATUS_OPTIONS = ['', 'aberta', 'em_andamento', 'concluida', 'cancelada'];
const PRIORIDADE_OPTIONS = ['', 'urgente', 'alta', 'media', 'baixa'];

export function ListaOrdens() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [busca, setBusca] = useState('');
  const status = searchParams.get('status') || '';
  const prioridade = searchParams.get('prioridade') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['ordens', status, prioridade],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (prioridade) params.set('prioridade', prioridade);
      params.set('limit', '100');
      return (await api.get(`/ordens?${params}`)).data;
    },
  });

  const ordens: OrdemServico[] = (data?.ordens || []).filter((os: OrdemServico) =>
    !busca || os.titulo.toLowerCase().includes(busca.toLowerCase()) ||
    os.numero.toLowerCase().includes(busca.toLowerCase()) ||
    os.equipamento_nome?.toLowerCase().includes(busca.toLowerCase())
  );

  const setFiltro = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Ordens de Serviço</h2>
          <p className="text-gray-500 text-sm mt-1">{data?.total || 0} ordens no total</p>
        </div>
        <Link
          to="/ordens/nova"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <PlusCircle size={18} />
          Nova OS
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search size={16} className="text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por número, título ou equipamento..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="flex-1 text-sm outline-none placeholder-gray-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-400" />
          <select
            value={status}
            onChange={(e) => setFiltro('status', e.target.value)}
            className="text-sm border-0 outline-none text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5"
          >
            <option value="">Todos os status</option>
            {STATUS_OPTIONS.filter(Boolean).map(s => (
              <option key={s} value={s}>{statusLabels[s]}</option>
            ))}
          </select>
          <select
            value={prioridade}
            onChange={(e) => setFiltro('prioridade', e.target.value)}
            className="text-sm border-0 outline-none text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5"
          >
            <option value="">Todas as prioridades</option>
            {PRIORIDADE_OPTIONS.filter(Boolean).map(p => (
              <option key={p} value={p}>{prioridadeLabels[p]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        ) : ordens.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg">Nenhuma OS encontrada</p>
            <p className="text-sm mt-1">Tente ajustar os filtros ou crie uma nova OS.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Número</th>
                <th className="text-left px-4 py-3">Título</th>
                <th className="text-left px-4 py-3">Equipamento</th>
                <th className="text-left px-4 py-3">Técnico</th>
                <th className="text-left px-4 py-3">Prioridade</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Abertura</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {ordens.map((os) => (
                <tr key={os.id} className={clsx('hover:bg-gray-50 transition-colors', os.prioridade === 'urgente' && 'bg-red-50/30')}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{os.numero}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800 truncate max-w-48">{os.titulo}</div>
                    <div className="text-xs text-gray-400">{tipoLabels[os.tipo]}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 truncate max-w-36">{os.equipamento_nome || '-'}</td>
                  <td className="px-4 py-3 text-gray-600 truncate max-w-32">{os.tecnico_nome || <span className="text-orange-500">Sem técnico</span>}</td>
                  <td className="px-4 py-3">
                    <Badge label={prioridadeLabels[os.prioridade]} colorClass={prioridadeColors[os.prioridade]} />
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={statusLabels[os.status]} colorClass={statusColors[os.status]} />
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(os.data_abertura)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/ordens/${os.id}`} className="text-blue-600 hover:text-blue-700">
                      <ChevronRight size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
