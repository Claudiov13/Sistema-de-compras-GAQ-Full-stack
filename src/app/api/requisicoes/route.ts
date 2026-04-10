import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import {
  buildDatasPadrao,
  buildSnapshotConfiguracao,
  getConfigScalar,
  getEtapasAtivasDoFluxo,
  getPrimeiraOrdemDoFluxo,
  resolveDocumentosObrigatorios,
  resolveFluxoAprovacao,
  resolveModalidadeDaRequisicao,
} from '@/lib/workflow'
import type {
  CampoRequisicaoAdmin,
  ConfiguracaoSistema,
  EtapaFluxo,
  FluxoAprovacao,
  MapeamentoColunaExterna,
  Modalidade,
  RegraDocumento,
  RegraModalidade,
  RequisicaoInsert,
  RespostaClassificacaoInsert,
  StatusRequisicao,
} from '@/lib/types'

interface CreateRequisicaoRequest extends Partial<RequisicaoInsert> {
  respostas?: Array<{ pergunta_id: string; resposta: boolean }>
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceClient()
    const url = new URL(request.url)
    const status = url.searchParams.get('status') as StatusRequisicao | null
    const page = Number.parseInt(url.searchParams.get('page') || '1', 10)
    const limit = Number.parseInt(url.searchParams.get('limit') || '20', 10)

    let query = supabase
      .from('requisicoes')
      .select(
        `
          *,
          requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo, email),
          area:areas_requisitantes!requisicoes_area_id_fkey(nome, sigla),
          modalidade_final:modalidades!requisicoes_modalidade_final_id_fkey(nome, tipo_rota),
          fluxo_aprovacao:fluxos_aprovacao!requisicoes_fluxo_aprovacao_id_fkey(nome, tipo_rota)
        `,
        { count: 'exact' }
      )
      .order('criado_em', { ascending: false })
      .range((page - 1) * limit, page * limit - 1)

    if (status) {
      query = query.eq('status', status)
    }

    const { data, count, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, total: count, page, limit })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro inesperado ao listar requisicoes.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceClient()
    const body = (await request.json()) as CreateRequisicaoRequest
    const { respostas = [], ...input } = body

    const [
      modalidadesRes,
      regrasModalidadeRes,
      regrasDocumentosRes,
      fluxosRes,
      etapasRes,
      camposRes,
      configsRes,
      mapeamentosRes,
    ] = await Promise.all([
      supabase.from('modalidades').select('*').eq('ativa', true).order('nome'),
      supabase.from('regras_modalidade').select('*').eq('ativa', true).order('prioridade'),
      supabase
        .from('regras_documentos')
        .select('*, documentos_padrao(*)')
        .eq('ativa', true)
        .order('nome'),
      supabase.from('fluxos_aprovacao').select('*').eq('ativo', true).order('ordem'),
      supabase.from('etapas_fluxo').select('*').eq('ativa', true).order('ordem'),
      supabase.from('campos_requisicao_admin').select('*').eq('ativo', true).order('ordem'),
      supabase.from('configuracoes_sistema').select('*'),
      supabase.from('mapeamentos_colunas_externas').select('*').eq('ativo', true).order('ordem'),
    ])

    if (
      modalidadesRes.error ||
      regrasModalidadeRes.error ||
      regrasDocumentosRes.error ||
      fluxosRes.error ||
      etapasRes.error ||
      camposRes.error ||
      configsRes.error ||
      mapeamentosRes.error
    ) {
      return NextResponse.json(
        {
          error:
            modalidadesRes.error?.message ||
            regrasModalidadeRes.error?.message ||
            regrasDocumentosRes.error?.message ||
            fluxosRes.error?.message ||
            etapasRes.error?.message ||
            camposRes.error?.message ||
            configsRes.error?.message ||
            mapeamentosRes.error?.message ||
            'Erro ao carregar configuracoes de negocio.',
        },
        { status: 500 }
      )
    }

    const modalidades = (modalidadesRes.data || []) as Modalidade[]
    const regrasModalidade = (regrasModalidadeRes.data || []) as RegraModalidade[]
    const regrasDocumentos = (regrasDocumentosRes.data || []) as RegraDocumento[]
    const fluxos = (fluxosRes.data || []) as FluxoAprovacao[]
    const etapas = (etapasRes.data || []) as EtapaFluxo[]
    const campos = (camposRes.data || []) as CampoRequisicaoAdmin[]
    const configs = (configsRes.data || []) as ConfiguracaoSistema[]
    const mapeamentos = (mapeamentosRes.data || []) as MapeamentoColunaExterna[]

    const baseRequisicao = {
      ...input,
      objeto: input.objeto?.trim() || '',
      detalhamento: input.detalhamento?.trim() || '',
      justificativa: input.justificativa?.trim() || '',
      projeto: input.projeto?.trim() || null,
      numero_sd: input.numero_sd?.trim() || null,
      centro_custo: input.centro_custo?.trim() || null,
      unidade_solicitante: input.unidade_solicitante?.trim() || null,
      fonte_recurso: input.fonte_recurso?.trim() || null,
      observacoes_internas: input.observacoes_internas?.trim() || null,
      valor_estimado: input.valor_nao_aplica ? null : input.valor_estimado ?? null,
    }

    const avaliacaoRequisicao = {
      tipo_objeto: baseRequisicao.tipo_objeto,
      fornecedor_exclusivo: baseRequisicao.fornecedor_exclusivo,
      arp_vigente: baseRequisicao.arp_vigente,
      credenciamento: baseRequisicao.credenciamento,
      servico_especializado: baseRequisicao.servico_especializado,
      dedicacao_exclusiva: baseRequisicao.dedicacao_exclusiva,
      valor_estimado:
        typeof baseRequisicao.valor_estimado === 'number'
          ? baseRequisicao.valor_estimado
          : baseRequisicao.valor_estimado == null
            ? null
            : Number(baseRequisicao.valor_estimado),
      objeto: baseRequisicao.objeto,
      abertura_sd: baseRequisicao.abertura_sd,
      fechamento_sd: baseRequisicao.fechamento_sd,
      previsao_entrega: baseRequisicao.previsao_entrega,
    }

    const modalidade = resolveModalidadeDaRequisicao(avaliacaoRequisicao, regrasModalidade, modalidades)
    const fluxo = resolveFluxoAprovacao(modalidade, fluxos)
    const etapasDoFluxo = fluxo ? getEtapasAtivasDoFluxo(etapas, fluxo.id) : []
    const ordemInicial = getPrimeiraOrdemDoFluxo(etapasDoFluxo)
    const statusInicial =
      etapasDoFluxo.find((etapa) => etapa.ordem === ordemInicial)?.status_entrada || 'EM_APROVACAO'
    const datasPadrao = buildDatasPadrao(avaliacaoRequisicao, configs)
    const passarPorContratosPadrao = getConfigScalar(configs, 'passar_por_contratos_padrao')

    const payload: RequisicaoInsert = {
      requisitante_id: baseRequisicao.requisitante_id || '',
      area_id: baseRequisicao.area_id || '',
      data_criacao: baseRequisicao.data_criacao || new Date().toISOString().slice(0, 10),
      status: statusInicial,
      objeto: baseRequisicao.objeto,
      detalhamento: baseRequisicao.detalhamento,
      justificativa: baseRequisicao.justificativa,
      projeto: baseRequisicao.projeto_nao_aplica ? null : baseRequisicao.projeto,
      projeto_nao_aplica: baseRequisicao.projeto_nao_aplica ?? false,
      previsao_entrega: baseRequisicao.previsao_entrega || '',
      valor_estimado:
        typeof baseRequisicao.valor_estimado === 'number'
          ? baseRequisicao.valor_estimado
          : baseRequisicao.valor_estimado == null
            ? null
            : Number(baseRequisicao.valor_estimado),
      valor_nao_aplica: baseRequisicao.valor_nao_aplica ?? false,
      tipo_objeto: baseRequisicao.tipo_objeto || '',
      fornecedor_exclusivo: baseRequisicao.fornecedor_exclusivo ?? false,
      padrao_mercado: baseRequisicao.padrao_mercado ?? false,
      arp_vigente: baseRequisicao.arp_vigente ?? false,
      credenciamento: baseRequisicao.credenciamento ?? false,
      servico_especializado: baseRequisicao.servico_especializado ?? false,
      dedicacao_exclusiva: baseRequisicao.dedicacao_exclusiva ?? false,
      modalidade_sugerida_id: modalidade?.id || null,
      modalidade_final_id: modalidade?.id || null,
      passar_por_contratos:
        typeof baseRequisicao.passar_por_contratos === 'boolean'
          ? baseRequisicao.passar_por_contratos
          : typeof passarPorContratosPadrao === 'boolean'
            ? passarPorContratosPadrao
            : true,
      numero_sd: baseRequisicao.numero_sd,
      abertura_sd: datasPadrao.abertura_sd,
      fechamento_sd: datasPadrao.fechamento_sd,
      centro_custo: baseRequisicao.centro_custo,
      unidade_solicitante: baseRequisicao.unidade_solicitante,
      fonte_recurso: baseRequisicao.fonte_recurso,
      prazo_execucao_dias: baseRequisicao.prazo_execucao_dias ?? null,
      observacoes_internas: baseRequisicao.observacoes_internas,
      dados_planilha: baseRequisicao.dados_planilha || {},
      fluxo_aprovacao_id: fluxo?.id || null,
      ordem_fluxo_atual: ordemInicial,
    }

    const { data: requisicao, error: requisicaoError } = await supabase
      .from('requisicoes')
      .insert(payload as unknown as Record<string, unknown>)
      .select()
      .single()

    if (requisicaoError) {
      return NextResponse.json({ error: requisicaoError.message }, { status: 400 })
    }

    if (respostas.length > 0) {
      const respostasPayload: RespostaClassificacaoInsert[] = respostas.map((resposta) => ({
        requisicao_id: requisicao.id,
        pergunta_id: resposta.pergunta_id,
        resposta: resposta.resposta,
      }))

      await supabase.from('respostas_classificacao').insert(respostasPayload as unknown as Record<string, unknown>[])
    }

    const documentosObrigatorios = resolveDocumentosObrigatorios(
      {
        ...requisicao,
        modalidade_final_id: modalidade?.id || null,
      },
      regrasDocumentos
    )

    const snapshotPayload = buildSnapshotConfiguracao({
      campos,
      regrasModalidade,
      regrasDocumentos,
      mapeamentos,
      fluxo,
      etapas: etapasDoFluxo,
      requisicao,
      modalidadeFinal: modalidade,
    })

    const { data: snapshot } = await supabase
      .from('snapshot_configuracao')
      .insert({
        requisicao_id: requisicao.id,
        ...snapshotPayload,
      })
      .select()
      .single()

    if (snapshot) {
      const snapshotDocumentos = documentosObrigatorios.documentos.map((documento) => ({
        snapshot_id: snapshot.id,
        nome: documento.nome,
        tipo: documento.tipo,
        obrigatorio: documento.obrigatorio,
        ordem: documento.ordem,
        template_url: documento.template_url,
      }))

      if (snapshotDocumentos.length > 0) {
        await supabase.from('snapshot_documentos').insert(snapshotDocumentos)
      }

      if (etapasDoFluxo.length > 0) {
        await supabase.from('snapshot_fluxo_etapas').insert(
          etapasDoFluxo.map((etapa) => ({
            snapshot_id: snapshot.id,
            nome: etapa.nome,
            papel_responsavel: etapa.papel_responsavel,
            grupo_aprovacao: etapa.grupo_aprovacao,
            ordem: etapa.ordem,
            status_entrada: etapa.status_entrada,
            status_saida_aprovacao: etapa.status_saida_aprovacao,
            ativa: etapa.ativa,
          }))
        )
      }
    }

    await supabase.from('audit_logs').insert({
      requisicao_id: requisicao.id,
      usuario_id: requisicao.requisitante_id,
      acao: 'CRIACAO_REQUISICAO',
      detalhes: {
        status: requisicao.status,
        modalidade: modalidade?.nome || null,
        fluxo: fluxo?.nome || null,
        abertura_sd: requisicao.abertura_sd,
        fechamento_sd: requisicao.fechamento_sd,
      },
    })

    return NextResponse.json(
      {
        data: requisicao,
        metadata: {
          modalidade,
          fluxo,
          ordem_inicial: ordemInicial,
          documentos_obrigatorios: documentosObrigatorios.documentos,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro inesperado ao criar requisicao.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
