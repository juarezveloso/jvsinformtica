import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import { Usuario } from '../types';
import { PlusCircle, X, Save, Loader2, Users } from 'lucide-react';

interface FormData {
  nome: string;
  email: string;
  senha: string;
  perfil: string;
}

const perfilLabels: Record<string, string> = { admin: 'Administrador', tecnico: 'Técnico', solicitante: 'Solicitante' };
const perfilColors: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-700',
  tecnico: 'bg-blue-100 text-blue-700',
  solicitante: 'bg-gray-100 text-gray-600',
};

export function Usuarios() {
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data: usuarios = [], isLoading } = useQuery<Usuario[]>({
    queryKey: ['usuarios'],
    queryFn: async () => (await api.get('/usuarios')).data,
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ defaultValues: { perfil: 'tecnico' } });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => (await api.post('/usuarios', data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['usuarios'] });
      reset();
      setShowForm(false);
    },
  });

  const inputCls = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Usuários</h2>
          <p className="text-gray-500 text-sm mt-1">{usuarios.length} usuários cadastrados</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          {showForm ? <X size={18} /> : <PlusCircle size={18} />}
          {showForm ? 'Cancelar' : 'Novo Usuário'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-semibold text-gray-700 mb-4">Cadastrar Usuário</h3>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
              <input {...register('nome', { required: true })} className={inputCls} placeholder="Nome completo" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
              <input type="email" {...register('email', { required: true })} className={inputCls} placeholder="email@empresa.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha *</label>
              <input type="password" {...register('senha', { required: true, minLength: 6 })} className={inputCls} placeholder="Mínimo 6 caracteres" />
              {errors.senha && <p className="text-xs text-red-500 mt-1">Mínimo 6 caracteres</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Perfil</label>
              <select {...register('perfil')} className={inputCls + ' bg-white'}>
                <option value="tecnico">Técnico</option>
                <option value="solicitante">Solicitante</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            {mutation.error && (
              <div className="col-span-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {(mutation.error as any)?.response?.data?.error || 'Erro ao criar usuário.'}
              </div>
            )}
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
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Nome</th>
                <th className="text-left px-4 py-3">E-mail</th>
                <th className="text-left px-4 py-3">Perfil</th>
                <th className="text-left px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {usuarios.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-xs font-bold text-blue-600">
                        {u.nome[0]}
                      </div>
                      <span className="font-medium text-gray-800">{u.nome}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${perfilColors[u.perfil]}`}>
                      {perfilLabels[u.perfil]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${u.ativo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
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
