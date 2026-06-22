import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import { Equipamento } from '../types';
import { PlusCircle, X, Save, Loader2, Wrench } from 'lucide-react';

interface FormData {
  codigo: string;
  nome: string;
  tipo: string;
  localizacao: string;
  fabricante?: string;
  modelo?: string;
  numero_serie?: string;
}

export function Equipamentos() {
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data: equipamentos = [], isLoading } = useQuery<Equipamento[]>({
    queryKey: ['equipamentos'],
    queryFn: async () => (await api.get('/equipamentos')).data,
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>();

  const mutation = useMutation({
    mutationFn: async (data: FormData) => (await api.post('/equipamentos', data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['equipamentos'] });
      reset();
      setShowForm(false);
    },
  });

  const inputCls = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Equipamentos</h2>
          <p className="text-gray-500 text-sm mt-1">{equipamentos.length} equipamentos cadastrados</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          {showForm ? <X size={18} /> : <PlusCircle size={18} />}
          {showForm ? 'Cancelar' : 'Novo Equipamento'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Cadastrar Equipamento</h3>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Código *</label>
              <input {...register('codigo', { required: true })} className={inputCls} placeholder="EQ-001" />
              {errors.codigo && <p className="text-xs text-red-500 mt-1">Obrigatório</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
              <input {...register('nome', { required: true })} className={inputCls} placeholder="Nome do equipamento" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
              <select {...register('tipo', { required: true })} className={inputCls + ' bg-white'}>
                <option value="">Selecione...</option>
                <option value="Mecânico">Mecânico</option>
                <option value="Elétrico">Elétrico</option>
                <option value="Eletrônico">Eletrônico</option>
                <option value="Hidráulico">Hidráulico</option>
                <option value="Pneumático">Pneumático</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Localização *</label>
              <input {...register('localizacao', { required: true })} className={inputCls} placeholder="Galpão A, Sala 3..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fabricante</label>
              <input {...register('fabricante')} className={inputCls} placeholder="Fabricante" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Modelo</label>
              <input {...register('modelo')} className={inputCls} placeholder="Modelo" />
            </div>
            <div className="col-span-2 flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
              <button type="submit" disabled={mutation.isPending} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div></div>
        ) : equipamentos.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Wrench size={32} className="mx-auto mb-3 opacity-30" />
            <p>Nenhum equipamento cadastrado.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Código</th>
                <th className="text-left px-4 py-3">Nome</th>
                <th className="text-left px-4 py-3">Tipo</th>
                <th className="text-left px-4 py-3">Localização</th>
                <th className="text-left px-4 py-3">Fabricante</th>
                <th className="text-left px-4 py-3">Modelo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {equipamentos.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{e.codigo}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{e.nome}</td>
                  <td className="px-4 py-3 text-gray-600">{e.tipo}</td>
                  <td className="px-4 py-3 text-gray-600">{e.localizacao}</td>
                  <td className="px-4 py-3 text-gray-500">{e.fabricante || '-'}</td>
                  <td className="px-4 py-3 text-gray-500">{e.modelo || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
