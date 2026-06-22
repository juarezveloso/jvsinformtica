import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'

import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { ListaOrdens } from './pages/ListaOrdens'
import { FormOS } from './pages/FormOS'
import { DetalheOS } from './pages/DetalheOS'
import { Equipamentos } from './pages/Equipamentos'
import { Usuarios } from './pages/Usuarios'
import { Layout } from './components/Layout'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } })

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/ordens" element={<PrivateRoute><ListaOrdens /></PrivateRoute>} />
          <Route path="/ordens/nova" element={<PrivateRoute><FormOS /></PrivateRoute>} />
          <Route path="/ordens/:id" element={<PrivateRoute><DetalheOS /></PrivateRoute>} />
          <Route path="/ordens/:id/editar" element={<PrivateRoute><FormOS /></PrivateRoute>} />
          <Route path="/equipamentos" element={<PrivateRoute><Equipamentos /></PrivateRoute>} />
          <Route path="/usuarios" element={<PrivateRoute><Usuarios /></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
)
