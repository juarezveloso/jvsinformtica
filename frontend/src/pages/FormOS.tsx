import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import { Equipamento, Usuario, OrdemServico } from '../types';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';

interface FormData {
  titulo: string;
  descricao: string;
  tipo: string;
  prioridade: string;
  status?: string;
  equipamento_id?: string;
  tecnico_id?: string;
  data_prevista?: string;
  observacoes?: string;
}

export function FormOS() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    defaultValues: { tipo: 'corretiva', prioridade: 'media' }
  });

  const { data: os } = useQuery<OrdemServico>({
    queryKey: ['os', id],
    queryFn: async () => (await api.get(`/ordens/${id}`)).data,
    enabled: isEditing,
  });

  const { data: equipamentos = [] } = useQuery<Equipamento[]>({
    queryKey: ['equipamentos'],
    queryFn: async () => (await api.get('/equipamentos')).data,
  });

  const { data: tecnicos = [] } = useQuery<Usuario[]>({
    queryKey: ['tecnicos'],
    queryFn: async () => (await api.get('/usuarios?perfil=tecnico')).data,
  });

  useEffect(() => {
    if (os) {
      reset({
        titulo: os.titulo,
        descricao: os.descricao,
        tipo: os.tipo,
        prioridade: os.prioridade,
        status: os.status,
        equipamento_id: os.equipamento_id?.toString() || '',
        tecnico_id: os.tecnico_id?.toString() || '',
        data_prevista: os.data_prevista?.split('T')[0] || '',
        observacoes: os.observacoes || '',
      });
    }
  }, [os, reset]);

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        equipamento_id: data.equipamento_id ? parseInt(data.equipamento_id) : null,
        tecnico_id: data.tecnico_id ? parseInt(data.tecnico_id) : null,
      };
      if (isEditing) return (await api.put(`/ordens/${id}`, payload)).data;
      return (await api.post('/ordens', payload)).data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['ordens'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/ordens/${data.id}`);
    },
  });

  const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );

  const inputCls = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const selectCls = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            {isEditing ? 'Editar OS' : 'Nova Ordem de Serviço'}
          </h2>
          {os && <p className="text-sm text-gray-400 mt-0.5">{os.numero}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h3 className="font-semibold text-gray-700 border-b pb-2">Informações Gerais</h3>

          <Field label="Título *" error={errors.titulo?.message}>
            <input {...register('titulo', { required: 'Título é obrigatório' })} className={inputCls} placeholder="Descreva o problema ou serviço" />
          </Field>

          <Field label="Descrição *" error={errors.descricao?.message}>
            <textarea {...register('descricao', { required: 'Descrição é obrigatória' })} rows={4} className={inputCls} placeholder="Detalhe o problema, sintomas e contexto..." />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Tipo">
              <select {...register('tipo')} className={selectCls}>
                <option value="corretiva">Corretiva</option>
                <option value="preventiva">Preventiva</option>
                <option value="preditiva">Preditiva</option>
                <option value="melhoria">Melhoria</option>
              </select>
            </Field>
            <Field label="Prioridade">
              <select {...register('prioridade')} className={selectCls}>
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </Field>
          </div>

          {isEditing && (
            <Field label="Status">
              <select {...register('status')} className={selectCls}>
                <option value="aberta">Aberta</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="concluida">Concluída</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </Field>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h3 className="font-semibold text-gray-700 border-b pb-2">Atribuição</h3>

          <Field label="Equipamento">
            <select {...register('equipamento_id')} className={selectCls}>
              <option value="">Selecione um equipamento...</option>
              {equipamentos.map((e) => (
                <option key={e.id} value={e.id}>{e.codigo} - {e.nome} ({e.localizacao})</option>
              ))}
            </select>
          </Field>

          <Field label="Técnico Responsável">
            <select {...register('tecnico_id')} className={selectCls}>
              <option value="">Sem técnico atribuído</option>
              {tecnicos.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </Field>

          <Field label="Data Prevista">
            <input type="date" {...register('data_prevista')} className={inputCls} />
          </Field>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h3 className="font-semibold text-gray-700 border-b pb-2">Observações</h3>
          <Field label="Observações adicionais">
            <textarea {...register('observacoes')} rows={3} className={inputCls} placeholder="Informações adicionais, instruções especiais..." />
          </Field>
        </div>

        {mutation.error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {(mutation.error as any)?.response?.data?.error || 'Erro ao salvar OS.'}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {mutation.isPending ? 'Salvando...' : 'Salvar OS'}
          </button>
        </div>
      </form>
    </div>
  );
}
