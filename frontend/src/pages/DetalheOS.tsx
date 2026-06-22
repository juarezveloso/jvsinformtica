import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { OrdemServico, HistoricoOS } from '../types';
import { Badge } from '../components/Badge';
import { statusLabels, statusColors, prioridadeLabels, prioridadeColors, tipoLabels, formatDate, formatDateTime } from '../utils/format';
import { ArrowLeft, Edit, Clock, MapPin, User, Calendar, AlertCircle } from 'lucide-react';

export function DetalheOS() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: os, isLoading } = useQuery<OrdemServico & { historico: HistoricoOS[] }>({
    queryKey: ['os', id],
    queryFn: async () => (await api.get(`/ordens/${id}`)).data,
  });

  const mudarStatus = useMutation({
    mutationFn: async (status: string) => {
      const body: Record<string, string> = { status };
      if (status === 'em_andamento' && !os?.data_inicio) body.data_inicio = new Date().toISOString();
      if (status === 'concluida') body.data_conclusao = new Date().toISOString();
      return (await api.put(`/ordens/${id}`, body)).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['os', id] });
      qc.invalidateQueries({ queryKey: ['ordens'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  if (!os) return <div className="text-center py-16 text-gray-400">OS não encontrada.</div>;

  const proximosStatus: Record<string, { status: string; label: string; color: string }[]> = {
    aberta: [{ status: 'em_andamento', label: 'Iniciar Atendimento', color: 'bg-yellow-500 hover:bg-yellow-600' }],
    em_andamento: [{ status: 'concluida', label: 'Marcar como Concluída', color: 'bg-green-500 hover:bg-green-600' }],
    concluida: [],
    cancelada: [],
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm text-gray-400 font-mono">{os.numero}</span>
            <Badge label={statusLabels[os.status]} colorClass={statusColors[os.status]} />
            <Badge label={prioridadeLabels[os.prioridade]} colorClass={prioridadeColors[os.prioridade]} />
            <Badge label={tipoLabels[os.tipo]} colorClass="bg-purple-100 text-purple-700" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mt-1 truncate">{os.titulo}</h2>
        </div>
        <Link to={`/ordens/${id}/editar`} className="flex items-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Edit size={16} />
          Editar
        </Link>
      </div>

      {/* Actions */}
      {proximosStatus[os.status]?.length > 0 && (
        <div className="flex gap-3">
          {proximosStatus[os.status].map(({ status, label, color }) => (
            <button
              key={status}
              onClick={() => mudarStatus.mutate(status)}
              disabled={mudarStatus.isPending}
              className={`${color} disabled:opacity-60 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors`}
            >
              {label}
            </button>
          ))}
          {os.status !== 'cancelada' && os.status !== 'concluida' && (
            <button
              onClick={() => mudarStatus.mutate('cancelada')}
              disabled={mudarStatus.isPending}
              className="border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Cancelar OS
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Main info */}
        <div className="col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-semibold text-gray-700 mb-3">Descrição</h3>
            <p className="text-gray-600 text-sm whitespace-pre-wrap">{os.descricao}</p>
            {os.observacoes && (
              <>
                <h3 className="font-semibold text-gray-700 mt-4 mb-3">Observações</h3>
                <p className="text-gray-600 text-sm whitespace-pre-wrap">{os.observacoes}</p>
              </>
            )}
          </div>

          {/* Histórico */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-semibold text-gray-700 mb-4">Histórico</h3>
            {os.historico?.length === 0 ? (
              <p className="text-sm text-gray-400">Sem histórico.</p>
            ) : (
              <div className="space-y-3">
                {os.historico?.map((h) => (
                  <div key={h.id} className="flex gap-3">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-gray-500">
                      {h.usuario_nome[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-700">{h.usuario_nome}</span>
                        <span className="text-xs text-gray-400">{formatDateTime(h.criado_em)}</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{h.descricao}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h3 className="font-semibold text-gray-700 border-b pb-2">Detalhes</h3>

            {os.equipamento_nome && (
              <div className="flex items-start gap-3">
                <AlertCircle size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Equipamento</p>
                  <p className="text-sm font-medium text-gray-700">{os.equipamento_nome}</p>
                  {os.equipamento_codigo && <p className="text-xs text-gray-400">{os.equipamento_codigo}</p>}
                </div>
              </div>
            )}

            {(os as any).localizacao && (
              <div className="flex items-start gap-3">
                <MapPin size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Localização</p>
                  <p className="text-sm font-medium text-gray-700">{(os as any).localizacao}</p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <User size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Solicitante</p>
                <p className="text-sm font-medium text-gray-700">{os.solicitante_nome || '-'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Técnico</p>
                <p className={`text-sm font-medium ${os.tecnico_nome ? 'text-gray-700' : 'text-orange-500'}`}>
                  {os.tecnico_nome || 'Não atribuído'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Abertura</p>
                <p className="text-sm font-medium text-gray-700">{formatDate(os.data_abertura)}</p>
              </div>
            </div>

            {os.data_prevista && (
              <div className="flex items-start gap-3">
                <Calendar size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Previsão</p>
                  <p className="text-sm font-medium text-gray-700">{formatDate(os.data_prevista)}</p>
                </div>
              </div>
            )}

            {os.data_conclusao && (
              <div className="flex items-start gap-3">
                <Calendar size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Conclusão</p>
                  <p className="text-sm font-medium text-green-600">{formatDate(os.data_conclusao)}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
