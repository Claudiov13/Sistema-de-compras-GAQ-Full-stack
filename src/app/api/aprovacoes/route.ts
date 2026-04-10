import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { evaluateApprovalTransition, getEtapasAtivasDoFluxo, resolveEtapaAtualPorPapel, resolveGrupoAprovacao } from '@/lib/workflow'
import type { Aprovacao, GrupoAprovacao, PapelUsuario, StatusRequisicao } from '@/lib/types'

interface CreateApprovalRequest {
  requisicao_id: string
  usuario_id: string
  papel: PapelUsuario
  acao: 'APROVAR' | 'RECUSAR'
  motivo?: string | null
}

function calculateLegacyStatus(params: {
  statusAtual: StatusRequisicao
  grupo: GrupoAprovacao
  acao: 'APROVAR' | 'RECUSAR'
  aprovacoes: Aprovacao[]
}) {
  const { statusAtual, grupo, acao, aprovacoes } = params

  if (acao === 'RECUSAR') {
    return statusAtual === 'CANCELADO' ? 'CANCELADO' : 'RECUSADO'
  }

  if (grupo === 'COMPRADORES' || grupo === 'CONTRATOS') {
    const grupoParalelo = grupo === 'COMPRADORES' ? 'CONTRATOS' : 'COMPRADORES'
    const houveAprovacaoParalela = aprovacoes.some(
      (aprovacao) => aprovacao.acao === 'APROVAR' && aprovacao.grupo === grupoParalelo
    )

    return houveAprovacaoParalela ? 'APROVADO_COMPRADORES_CONTRATOS' : statusAtual
  }

  return 'EM_ANDAMENTO'
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceClient()
    const body = (await request.json()) as CreateApprovalRequest
    const grupo = resolveGrupoAprovacao(body.papel)

    const { data: requisicao, error: requisicaoError } = await supabase
      .from('requisicoes')
      .select('id, status, fluxo_aprovacao_id, ordem_fluxo_atual')
      .eq('id', body.requisicao_id)
      .single()

    if (requisicaoError || !requisicao) {
      return NextResponse.json({ error: requisicaoError?.message || 'Requisicao nao encontrada.' }, { status: 404 })
    }

    const { data: aprovacoesExistentes } = await supabase
      .from('aprovacoes')
      .select('*')
      .eq('requisicao_id', body.requisicao_id)
      .order('data_decisao', { ascending: false })

    const aprovacoes = (aprovacoesExistentes || []) as Aprovacao[]

    let etapaAtualId: string | null = null
    let statusResultante: StatusRequisicao
    let ordemFluxoAtual = requisicao.ordem_fluxo_atual

    if (requisicao.fluxo_aprovacao_id) {
      const { data: etapasRes, error: etapasError } = await supabase
        .from('etapas_fluxo')
        .select('*')
        .eq('fluxo_id', requisicao.fluxo_aprovacao_id)
        .eq('ativa', true)
        .order('ordem')

      if (etapasError) {
        return NextResponse.json({ error: etapasError.message }, { status: 500 })
      }

      const etapas = getEtapasAtivasDoFluxo(etapasRes || [], requisicao.fluxo_aprovacao_id)
      const etapaAtual = resolveEtapaAtualPorPapel(etapas, requisicao.ordem_fluxo_atual, body.papel)

      if (!etapaAtual) {
        return NextResponse.json(
          { error: 'Nao existe etapa de aprovacao configurada para este papel na ordem atual do fluxo.' },
          { status: 403 }
        )
      }

      const jaAprovouEstaEtapa = aprovacoes.some(
        (aprovacao) => aprovacao.usuario_id === body.usuario_id && aprovacao.etapa_fluxo_id === etapaAtual.id
      )

      if (jaAprovouEstaEtapa) {
        return NextResponse.json({ error: 'Esta etapa ja foi avaliada por este usuario.' }, { status: 409 })
      }

      etapaAtualId = etapaAtual.id

      const transition = evaluateApprovalTransition({
        requisicao,
        etapas,
        aprovacoes,
        etapaAtual,
        novaAcao: body.acao,
      })

      statusResultante = transition.nextStatus
      ordemFluxoAtual = transition.nextOrder
    } else {
      statusResultante = calculateLegacyStatus({
        statusAtual: requisicao.status,
        grupo,
        acao: body.acao,
        aprovacoes,
      })
    }

    const { data: aprovacao, error: aprovacaoError } = await supabase
      .from('aprovacoes')
      .insert({
        requisicao_id: body.requisicao_id,
        grupo,
        usuario_id: body.usuario_id,
        etapa_fluxo_id: etapaAtualId,
        acao: body.acao,
        motivo: body.motivo || null,
        status_resultante: statusResultante,
      })
      .select()
      .single()

    if (aprovacaoError || !aprovacao) {
      return NextResponse.json({ error: aprovacaoError?.message || 'Erro ao registrar aprovacao.' }, { status: 400 })
    }

    await supabase
      .from('requisicoes')
      .update({
        status: statusResultante,
        ordem_fluxo_atual: ordemFluxoAtual,
      })
      .eq('id', body.requisicao_id)

    await supabase.from('audit_logs').insert({
      requisicao_id: body.requisicao_id,
      usuario_id: body.usuario_id,
      acao: `APROVACAO_${body.acao}`,
      detalhes: {
        grupo,
        etapa_fluxo_id: etapaAtualId,
        motivo: body.motivo || null,
        novo_status: statusResultante,
        ordem_fluxo_atual: ordemFluxoAtual,
      },
    })

    return NextResponse.json(
      {
        data: aprovacao,
        metadata: {
          novo_status: statusResultante,
          ordem_fluxo_atual: ordemFluxoAtual,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro inesperado ao aprovar requisicao.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
