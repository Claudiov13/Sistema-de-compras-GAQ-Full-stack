import type {
  Aprovacao,
  CampoRequisicaoAdmin,
  ConfiguracaoSistema,
  DocumentoPadrao,
  EtapaFluxo,
  FluxoAprovacao,
  GrupoAprovacao,
  Json,
  Modalidade,
  MapeamentoColunaExterna,
  RegraDocumento,
  RegraModalidade,
  Requisicao,
  StatusRequisicao,
  PapelUsuario,
} from './types'
import { calcularModalidade } from './utils'

interface DocumentoObrigatorioResult {
  regra: RegraDocumento | null
  documentos: DocumentoPadrao[]
}

export interface ApprovalTransitionResult {
  nextStatus: StatusRequisicao
  nextOrder: number
  etapaAtual: EtapaFluxo | null
  etapaSeguinte: EtapaFluxo | null
}

export function getConfigValue(configs: ConfiguracaoSistema[], chave: string): Json | null {
  const config = configs.find((item) => item.chave === chave)
  return config?.valor_json ?? null
}

export function getConfigScalar(configs: ConfiguracaoSistema[], chave: string): string | boolean | number | null {
  const config = getConfigValue(configs, chave)
  if (!config || Array.isArray(config) || typeof config !== 'object') {
    return null
  }

  const value = config.valor
  if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
    return value
  }

  return null
}

export function getCampoConfig(campos: CampoRequisicaoAdmin[], chave: string) {
  return campos.find((campo) => campo.chave === chave)
}

export function getCampoLabel(campos: CampoRequisicaoAdmin[], chave: string, fallback: string) {
  return getCampoConfig(campos, chave)?.rotulo || fallback
}

export function getCampoRequired(campos: CampoRequisicaoAdmin[], chave: string, fallback = false) {
  const config = getCampoConfig(campos, chave)
  return config?.obrigatorio ?? fallback
}

export function getCampoVisible(campos: CampoRequisicaoAdmin[], chave: string, fallback = true) {
  const config = getCampoConfig(campos, chave)
  return config?.visivel ?? fallback
}

export function getCampoHelp(campos: CampoRequisicaoAdmin[], chave: string) {
  return getCampoConfig(campos, chave)?.descricao_ajuda || undefined
}

export function getCampoPlaceholder(campos: CampoRequisicaoAdmin[], chave: string, fallback?: string) {
  return getCampoConfig(campos, chave)?.placeholder || fallback
}

export function getCampoDefault(campos: CampoRequisicaoAdmin[], chave: string): Json | null {
  return getCampoConfig(campos, chave)?.valor_padrao_json ?? null
}

export function resolveModalidadeDaRequisicao(
  requisicao: Partial<Requisicao>,
  regras: RegraModalidade[],
  modalidades: Modalidade[]
) {
  const modalidadeId = calcularModalidade(requisicao, regras)
  return modalidades.find((modalidade) => modalidade.id === modalidadeId) || null
}

function matchesDocumentoRule(requisicao: Partial<Requisicao>, regra: RegraDocumento) {
  const valor = requisicao.valor_estimado ?? 0

  if (regra.modalidade_id && regra.modalidade_id !== requisicao.modalidade_final_id) {
    return false
  }

  if (regra.valor_min != null && valor < regra.valor_min) {
    return false
  }

  if (regra.valor_max != null && valor > regra.valor_max) {
    return false
  }

  return regra.ativa
}

export function resolveDocumentosObrigatorios(
  requisicao: Partial<Requisicao>,
  regras: RegraDocumento[]
): DocumentoObrigatorioResult {
  const regra = regras.find((item) => matchesDocumentoRule(requisicao, item)) || null

  return {
    regra,
    documentos: regra?.documentos_padrao?.slice().sort((a, b) => a.ordem - b.ordem) || [],
  }
}

export function resolveGrupoAprovacao(papel: PapelUsuario): GrupoAprovacao {
  if (papel === 'GRUPO_COMPRADORES') return 'COMPRADORES'
  if (papel === 'GRUPO_CONTRATOS') return 'CONTRATOS'
  if (papel === 'GERENTE_GAQ') return 'GERENTE_GAQ'
  return 'CHEFE'
}

export function resolveFluxoAprovacao(
  modalidade: Modalidade | null,
  fluxos: FluxoAprovacao[]
) {
  if (!modalidade) return null

  return (
    fluxos.find((fluxo) => fluxo.ativo && fluxo.modalidade_id === modalidade.id) ||
    fluxos.find((fluxo) => fluxo.ativo && fluxo.tipo_rota === modalidade.tipo_rota) ||
    null
  )
}

export function getEtapasOrdenadas(etapas: EtapaFluxo[]) {
  return etapas.slice().sort((a, b) => {
    if (a.ordem === b.ordem) {
      return a.nome.localeCompare(b.nome)
    }
    return a.ordem - b.ordem
  })
}

export function getEtapasAtivasDoFluxo(etapas: EtapaFluxo[], fluxoId: string) {
  return getEtapasOrdenadas(etapas).filter((etapa) => etapa.fluxo_id === fluxoId && etapa.ativa)
}

export function getPrimeiraOrdemDoFluxo(etapas: EtapaFluxo[]) {
  const primeiraEtapa = getEtapasOrdenadas(etapas)[0]
  return primeiraEtapa?.ordem ?? 1
}

export function getEtapasDaOrdem(etapas: EtapaFluxo[], ordem: number) {
  return getEtapasOrdenadas(etapas).filter((etapa) => etapa.ordem === ordem)
}

export function getProximaOrdem(etapas: EtapaFluxo[], ordemAtual: number) {
  const proximaEtapa = getEtapasOrdenadas(etapas).find((etapa) => etapa.ordem > ordemAtual)
  return proximaEtapa?.ordem ?? null
}

export function resolveEtapaAtualPorPapel(
  etapas: EtapaFluxo[],
  ordemAtual: number,
  papel: PapelUsuario
) {
  return getEtapasDaOrdem(etapas, ordemAtual).find((etapa) => etapa.papel_responsavel === papel) || null
}

export function buildDatasPadrao(
  input: Partial<Requisicao>,
  configs: ConfiguracaoSistema[]
) {
  const aberturaPadrao = getConfigScalar(configs, 'abertura_sd_padrao')
  const fechamentoPadrao = getConfigScalar(configs, 'fechamento_sd_padrao')

  return {
    abertura_sd:
      input.abertura_sd ||
      (typeof aberturaPadrao === 'string' ? aberturaPadrao.slice(0, 10) : null),
    fechamento_sd:
      input.fechamento_sd ||
      (typeof fechamentoPadrao === 'string' ? fechamentoPadrao.slice(0, 10) : null),
  }
}

export function buildSnapshotConfiguracao(params: {
  campos: CampoRequisicaoAdmin[]
  regrasModalidade: RegraModalidade[]
  regrasDocumentos: RegraDocumento[]
  mapeamentos: MapeamentoColunaExterna[]
  fluxo: FluxoAprovacao | null
  etapas: EtapaFluxo[]
  requisicao: Partial<Requisicao>
  modalidadeFinal: Modalidade | null
}) {
  const { campos, regrasModalidade, regrasDocumentos, mapeamentos, fluxo, etapas, requisicao, modalidadeFinal } =
    params

  return {
    modalidade_final: modalidadeFinal?.nome || null,
    regras_modalidade_json: regrasModalidade,
    regras_documentos_json: regrasDocumentos,
    campos_formulario_json: campos,
    fluxo_aprovacao_json: {
      fluxo,
      etapas,
      ordem_atual: requisicao.ordem_fluxo_atual ?? null,
    },
    mapeamentos_importacao_json: mapeamentos,
    datas_referencia_json: {
      abertura_sd: requisicao.abertura_sd || null,
      fechamento_sd: requisicao.fechamento_sd || null,
      previsao_entrega: requisicao.previsao_entrega || null,
    },
  }
}

export function evaluateApprovalTransition(params: {
  requisicao: Pick<Requisicao, 'ordem_fluxo_atual' | 'status'>
  etapas: EtapaFluxo[]
  aprovacoes: Aprovacao[]
  etapaAtual: EtapaFluxo
  novaAcao: Aprovacao['acao']
}): ApprovalTransitionResult {
  const { requisicao, etapas, aprovacoes, etapaAtual, novaAcao } = params

  if (novaAcao === 'RECUSAR') {
    return {
      nextStatus: etapaAtual.status_saida_recusa,
      nextOrder: requisicao.ordem_fluxo_atual,
      etapaAtual,
      etapaSeguinte: null,
    }
  }

  const etapasDaOrdem = getEtapasDaOrdem(etapas, requisicao.ordem_fluxo_atual)
  const aprovacoesAprovadas = new Set(
    aprovacoes
      .filter((aprovacao) => aprovacao.acao === 'APROVAR' && aprovacao.etapa_fluxo_id)
      .map((aprovacao) => aprovacao.etapa_fluxo_id as string)
  )

  aprovacoesAprovadas.add(etapaAtual.id)

  const ordemConcluida = etapasDaOrdem.every((etapa) => aprovacoesAprovadas.has(etapa.id))

  if (!ordemConcluida) {
    return {
      nextStatus: etapaAtual.status_entrada,
      nextOrder: requisicao.ordem_fluxo_atual,
      etapaAtual,
      etapaSeguinte: etapaAtual,
    }
  }

  const proximaOrdem = getProximaOrdem(etapas, requisicao.ordem_fluxo_atual)

  if (proximaOrdem == null) {
    return {
      nextStatus: etapaAtual.status_saida_aprovacao || 'EM_ANDAMENTO',
      nextOrder: requisicao.ordem_fluxo_atual,
      etapaAtual,
      etapaSeguinte: null,
    }
  }

  const proximaEtapa = getEtapasDaOrdem(etapas, proximaOrdem)[0] || null

  return {
    nextStatus: proximaEtapa?.status_entrada || etapaAtual.status_saida_aprovacao || 'EM_ANDAMENTO',
    nextOrder: proximaOrdem,
    etapaAtual,
    etapaSeguinte: proximaEtapa,
  }
}
