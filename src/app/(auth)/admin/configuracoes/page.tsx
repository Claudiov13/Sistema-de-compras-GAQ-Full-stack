'use client'

import { useEffect, useMemo, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Select, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import type { ConfiguracaoSistema, Json } from '@/lib/types'
import { CalendarRange, Edit2, Plus, Settings2 } from 'lucide-react'

type ConfigValueType = 'string' | 'number' | 'boolean' | 'date' | 'json'

const TYPE_OPTIONS = [
  { value: 'string', label: 'Texto' },
  { value: 'number', label: 'Numero' },
  { value: 'boolean', label: 'Booleano' },
  { value: 'date', label: 'Data' },
  { value: 'json', label: 'JSON' },
]

const INITIAL_FORM = {
  chave: '',
  descricao: '',
  tipo: 'string' as ConfigValueType,
  valorTexto: '',
  valorBooleano: false,
}

function extractConfigValue(config: ConfiguracaoSistema): Json {
  const raw = config.valor_json
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'valor' in raw) {
    return raw.valor as Json
  }

  return raw
}

function inferValueType(value: Json): ConfigValueType {
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return 'date'
  if (typeof value === 'string') return 'string'
  return 'json'
}

function stringifyValue(value: Json) {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  return JSON.stringify(value, null, 2)
}

function renderValue(value: Json) {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'Sim' : 'Nao'
  return JSON.stringify(value)
}

function buildJsonValue(tipo: ConfigValueType, valorTexto: string, valorBooleano: boolean): Json {
  if (tipo === 'boolean') {
    return { valor: valorBooleano }
  }

  if (tipo === 'number') {
    return { valor: Number(valorTexto || 0) }
  }

  if (tipo === 'json') {
    const parsed = valorTexto.trim() ? JSON.parse(valorTexto) : {}
    return { valor: parsed }
  }

  return { valor: valorTexto }
}

export default function ConfiguracoesAdminPage() {
  const { isAdmin } = useAuth()
  const [configuracoes, setConfiguracoes] = useState<ConfiguracaoSistema[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ConfiguracaoSistema | null>(null)
  const [form, setForm] = useState(INITIAL_FORM)

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('configuracoes_sistema').select('*').order('chave')
    if (data) {
      setConfiguracoes(data as ConfiguracaoSistema[])
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  const destaqueSd = useMemo(() => {
    const abertura = configuracoes.find((item) => item.chave === 'abertura_sd_padrao')
    const fechamento = configuracoes.find((item) => item.chave === 'fechamento_sd_padrao')
    const contratos = configuracoes.find((item) => item.chave === 'passar_por_contratos_padrao')

    return {
      abertura: abertura ? renderValue(extractConfigValue(abertura)) : '--',
      fechamento: fechamento ? renderValue(extractConfigValue(fechamento)) : '--',
      contratos: contratos ? renderValue(extractConfigValue(contratos)) : '--',
    }
  }, [configuracoes])

  function openNew() {
    setEditing(null)
    setForm(INITIAL_FORM)
    setModalOpen(true)
  }

  function openEdit(configuracao: ConfiguracaoSistema) {
    const value = extractConfigValue(configuracao)
    const inferredType = inferValueType(value)

    setEditing(configuracao)
    setForm({
      chave: configuracao.chave,
      descricao: configuracao.descricao || '',
      tipo: inferredType,
      valorTexto: inferredType === 'boolean' ? '' : stringifyValue(value),
      valorBooleano: typeof value === 'boolean' ? value : false,
    })
    setModalOpen(true)
  }

  async function handleSave() {
    const supabase = createClient()
    const payload = {
      chave: form.chave,
      descricao: form.descricao || null,
      valor_json: buildJsonValue(form.tipo, form.valorTexto, form.valorBooleano),
      editavel_admin: true,
    }

    if (editing) {
      await supabase.from('configuracoes_sistema').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('configuracoes_sistema').insert(payload)
    }

    setModalOpen(false)
    await load()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header
        title="Configuracoes do sistema"
        subtitle="Edite datas SD, parametros padrao e mensagens operacionais sem alterar codigo."
      />

      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-amber-200 bg-[linear-gradient(135deg,rgba(255,255,255,0.96)_0%,rgba(255,244,220,0.95)_45%,rgba(255,221,160,0.9)_100%)] p-6 shadow-[0_24px_80px_rgba(180,83,9,0.12)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-amber-600/75">Janela SD</p>
            <h2 className="mt-3 max-w-xl text-3xl font-extrabold tracking-tight text-amber-950">
              Datas referencia usadas na abertura de novas demandas
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-amber-800/80">
              O wizard le essas configuracoes automaticamente. Se o admin mudar abertura ou fechamento SD aqui,
              os novos processos passam a usar os valores atualizados.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={openNew}>
                <Plus size={16} />
                Nova configuracao
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <Card className="overflow-hidden">
              <CardContent className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-500/70">Abertura SD</p>
                <p className="mt-3 text-xl font-bold text-amber-950">{destaqueSd.abertura}</p>
              </CardContent>
            </Card>
            <Card className="overflow-hidden">
              <CardContent className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-500/70">Fechamento SD</p>
                <p className="mt-3 text-xl font-bold text-amber-950">{destaqueSd.fechamento}</p>
              </CardContent>
            </Card>
            <Card className="overflow-hidden">
              <CardContent className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-500/70">Passa por contratos</p>
                <p className="mt-3 text-xl font-bold text-amber-950">{destaqueSd.contratos}</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid gap-4">
          {configuracoes.map((configuracao) => {
            const value = extractConfigValue(configuracao)

            return (
              <Card key={configuracao.id} hover>
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                        <CalendarRange size={18} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-amber-950">{configuracao.chave}</h3>
                        <p className="text-sm text-amber-600">{configuracao.descricao || 'Sem descricao cadastrada.'}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{inferValueType(value)}</Badge>
                      <Badge variant="default">{configuracao.editavel_admin ? 'Editavel pelo admin' : 'Bloqueado'}</Badge>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:items-end">
                    <div className="max-w-xl rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
                      {renderValue(value)}
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(configuracao)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-white px-4 py-2 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-50"
                    >
                      <Edit2 size={16} />
                      Editar
                    </button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar configuracao' : 'Nova configuracao'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              id="config-chave"
              label="Chave"
              value={form.chave}
              onChange={(event) => setForm((prev) => ({ ...prev, chave: event.target.value }))}
              disabled={Boolean(editing)}
            />
            <Select
              id="config-tipo"
              label="Tipo do valor"
              options={TYPE_OPTIONS}
              value={form.tipo}
              onChange={(event) => setForm((prev) => ({ ...prev, tipo: event.target.value as ConfigValueType }))}
            />
          </div>

          <Textarea
            id="config-descricao"
            label="Descricao"
            value={form.descricao}
            onChange={(event) => setForm((prev) => ({ ...prev, descricao: event.target.value }))}
          />

          {form.tipo === 'boolean' ? (
            <label className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-sm font-semibold text-amber-900">
              <input
                type="checkbox"
                checked={form.valorBooleano}
                onChange={(event) => setForm((prev) => ({ ...prev, valorBooleano: event.target.checked }))}
                className="rounded border-amber-300 text-amber-600"
              />
              Valor verdadeiro
            </label>
          ) : form.tipo === 'json' ? (
            <Textarea
              id="config-json"
              label="Valor JSON"
              value={form.valorTexto}
              onChange={(event) => setForm((prev) => ({ ...prev, valorTexto: event.target.value }))}
              className="min-h-[180px] font-mono text-xs"
            />
          ) : (
            <Input
              id="config-valor"
              type={form.tipo === 'number' ? 'number' : form.tipo === 'date' ? 'date' : 'text'}
              label="Valor"
              value={form.valorTexto}
              onChange={(event) => setForm((prev) => ({ ...prev, valorTexto: event.target.value }))}
            />
          )}

          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>
              <Settings2 size={16} />
              Salvar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
