export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type PapelUsuario =
  | 'REQUISITANTE'
  | 'GRUPO_COMPRADORES'
  | 'GRUPO_CONTRATOS'
  | 'GERENTE_GAQ'
  | 'CHEFE'
  | 'CHEFE_COMPRA_DIRETA'
  | 'CHEFE_LICITACAO'
  | 'ADMIN'

export type StatusRequisicao =
  | 'RASCUNHO'
  | 'EM_APROVACAO'
  | 'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA'
  | 'EM_APROVACAO_CHEFE_LICITACAO'
  | 'APROVADO_COMPRADORES_CONTRATOS'
  | 'RECUSADO'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO'

export type AcaoAprovacao = 'APROVAR' | 'RECUSAR' | 'REENVIAR' | 'CANCELAR'

export type GrupoAprovacao = 'COMPRADORES' | 'CONTRATOS' | 'CHEFE' | 'GERENTE_GAQ'

export type TipoRota = 'NEGOCIACAO_DIRETA' | 'LICITACAO'

export type TipoCampoFormulario =
  | 'TEXT'
  | 'TEXTAREA'
  | 'DATE'
  | 'NUMBER'
  | 'CURRENCY'
  | 'BOOLEAN'
  | 'SELECT'

export type OrigemMapeamento = 'EXCEL' | 'IMPORTACAO_MANUAL' | 'API_EXTERNA'

type TableDefinition<Row> = {
  Row: Row & Record<string, unknown>
  Insert: Record<string, unknown>
  Update: Record<string, unknown>
  Relationships: []
}

export interface Usuario {
  id: string
  auth_id: string | null
  nome_completo: string
  email: string
  telefone: string | null
  papel: PapelUsuario
  ativo: boolean
  criado_em: string
  atualizado_em: string
}

export interface UsuarioInsert {
  id?: string
  auth_id?: string | null
  nome_completo: string
  email: string
  telefone?: string | null
  papel?: PapelUsuario
  ativo?: boolean
}

export interface UsuarioUpdate {
  auth_id?: string | null
  nome_completo?: string
  email?: string
  telefone?: string | null
  papel?: PapelUsuario
  ativo?: boolean
  atualizado_em?: string
}

export interface AreaRequisitante {
  id: string
  nome: string
  sigla: string | null
  ativa: boolean
  criado_em: string
}

export interface AreaRequisitanteInsert {
  id?: string
  nome: string
  sigla?: string | null
  ativa?: boolean
}

export interface AreaRequisitanteUpdate {
  nome?: string
  sigla?: string | null
  ativa?: boolean
}

export interface Modalidade {
  id: string
  nome: string
  descricao: string | null
  tipo_rota: TipoRota
  ativa: boolean
  criado_em: string
}

export interface ModalidadeInsert {
  id?: string
  nome: string
  descricao?: string | null
  tipo_rota: TipoRota
  ativa?: boolean
}

export interface ModalidadeUpdate {
  nome?: string
  descricao?: string | null
  tipo_rota?: TipoRota
  ativa?: boolean
}

export interface Requisicao {
  id: string
  numero: string
  requisitante_id: string
  area_id: string
  data_criacao: string
  status: StatusRequisicao
  objeto: string
  detalhamento: string
  justificativa: string
  projeto: string | null
  projeto_nao_aplica: boolean
  previsao_entrega: string
  valor_estimado: number | null
  valor_nao_aplica: boolean
  tipo_objeto: string
  fornecedor_exclusivo: boolean
  padrao_mercado: boolean
  arp_vigente: boolean
  credenciamento: boolean
  servico_especializado: boolean
  dedicacao_exclusiva: boolean
  modalidade_sugerida_id: string | null
  modalidade_final_id: string | null
  modalidade_alterada_pela_chefia: boolean
  motivo_alteracao_modalidade: string | null
  passar_por_contratos: boolean
  comprador_responsavel_id: string | null
  motivo_cancelamento: string | null
  data_cancelamento: string | null
  usuario_cancelamento_id: string | null
  numero_sd: string | null
  abertura_sd: string | null
  fechamento_sd: string | null
  centro_custo: string | null
  unidade_solicitante: string | null
  fonte_recurso: string | null
  prazo_execucao_dias: number | null
  observacoes_internas: string | null
  dados_planilha: Json
  fluxo_aprovacao_id: string | null
  ordem_fluxo_atual: number
  criado_em: string
  atualizado_em: string
  requisitante?: Usuario
  area?: AreaRequisitante
  modalidade_sugerida?: Modalidade
  modalidade_final?: Modalidade
  comprador_responsavel?: Usuario
  fluxo_aprovacao?: FluxoAprovacao
}

export interface RequisicaoInsert {
  id?: string
  numero?: string | null
  requisitante_id: string
  area_id: string
  data_criacao?: string
  status?: StatusRequisicao
  objeto: string
  detalhamento: string
  justificativa: string
  projeto?: string | null
  projeto_nao_aplica?: boolean
  previsao_entrega: string
  valor_estimado?: number | null
  valor_nao_aplica?: boolean
  tipo_objeto: string
  fornecedor_exclusivo?: boolean
  padrao_mercado?: boolean
  arp_vigente?: boolean
  credenciamento?: boolean
  servico_especializado?: boolean
  dedicacao_exclusiva?: boolean
  modalidade_sugerida_id?: string | null
  modalidade_final_id?: string | null
  modalidade_alterada_pela_chefia?: boolean
  motivo_alteracao_modalidade?: string | null
  passar_por_contratos?: boolean
  comprador_responsavel_id?: string | null
  motivo_cancelamento?: string | null
  data_cancelamento?: string | null
  usuario_cancelamento_id?: string | null
  numero_sd?: string | null
  abertura_sd?: string | null
  fechamento_sd?: string | null
  centro_custo?: string | null
  unidade_solicitante?: string | null
  fonte_recurso?: string | null
  prazo_execucao_dias?: number | null
  observacoes_internas?: string | null
  dados_planilha?: Json
  fluxo_aprovacao_id?: string | null
  ordem_fluxo_atual?: number
}

export interface RequisicaoUpdate {
  numero?: string | null
  requisitante_id?: string
  area_id?: string
  data_criacao?: string
  status?: StatusRequisicao
  objeto?: string
  detalhamento?: string
  justificativa?: string
  projeto?: string | null
  projeto_nao_aplica?: boolean
  previsao_entrega?: string
  valor_estimado?: number | null
  valor_nao_aplica?: boolean
  tipo_objeto?: string
  fornecedor_exclusivo?: boolean
  padrao_mercado?: boolean
  arp_vigente?: boolean
  credenciamento?: boolean
  servico_especializado?: boolean
  dedicacao_exclusiva?: boolean
  modalidade_sugerida_id?: string | null
  modalidade_final_id?: string | null
  modalidade_alterada_pela_chefia?: boolean
  motivo_alteracao_modalidade?: string | null
  passar_por_contratos?: boolean
  comprador_responsavel_id?: string | null
  motivo_cancelamento?: string | null
  data_cancelamento?: string | null
  usuario_cancelamento_id?: string | null
  numero_sd?: string | null
  abertura_sd?: string | null
  fechamento_sd?: string | null
  centro_custo?: string | null
  unidade_solicitante?: string | null
  fonte_recurso?: string | null
  prazo_execucao_dias?: number | null
  observacoes_internas?: string | null
  dados_planilha?: Json
  fluxo_aprovacao_id?: string | null
  ordem_fluxo_atual?: number
  atualizado_em?: string
}

export interface PerguntaClassificacao {
  id: string
  texto: string
  descricao_ajuda: string | null
  ativa: boolean
  ordem: number
  criado_em: string
}

export interface PerguntaClassificacaoInsert {
  id?: string
  texto: string
  descricao_ajuda?: string | null
  ativa?: boolean
  ordem?: number
}

export interface PerguntaClassificacaoUpdate {
  texto?: string
  descricao_ajuda?: string | null
  ativa?: boolean
  ordem?: number
}

export interface RespostaClassificacao {
  id: string
  requisicao_id: string
  pergunta_id: string
  resposta: boolean
}

export interface RespostaClassificacaoInsert {
  id?: string
  requisicao_id: string
  pergunta_id: string
  resposta: boolean
}

export interface RespostaClassificacaoUpdate {
  resposta?: boolean
}

export interface RegraModalidade {
  id: string
  nome: string
  descricao: string | null
  ativa: boolean
  prioridade: number
  tipo_objeto: string | null
  fornecedor_exclusivo: boolean | null
  arp_vigente: boolean | null
  credenciamento: boolean | null
  servico_especializado: boolean | null
  dedicacao_exclusiva: boolean | null
  valor_min: number | null
  valor_max: number | null
  palavra_chave_objeto: string | null
  modalidade_resultante_id: string
  criado_em: string
  atualizado_em: string
  modalidade_resultante?: Modalidade
}

export interface RegraModalidadeInsert {
  id?: string
  nome: string
  descricao?: string | null
  ativa?: boolean
  prioridade?: number
  tipo_objeto?: string | null
  fornecedor_exclusivo?: boolean | null
  arp_vigente?: boolean | null
  credenciamento?: boolean | null
  servico_especializado?: boolean | null
  dedicacao_exclusiva?: boolean | null
  valor_min?: number | null
  valor_max?: number | null
  palavra_chave_objeto?: string | null
  modalidade_resultante_id: string
}

export interface RegraModalidadeUpdate {
  nome?: string
  descricao?: string | null
  ativa?: boolean
  prioridade?: number
  tipo_objeto?: string | null
  fornecedor_exclusivo?: boolean | null
  arp_vigente?: boolean | null
  credenciamento?: boolean | null
  servico_especializado?: boolean | null
  dedicacao_exclusiva?: boolean | null
  valor_min?: number | null
  valor_max?: number | null
  palavra_chave_objeto?: string | null
  modalidade_resultante_id?: string
  atualizado_em?: string
}

export interface RegraDocumento {
  id: string
  nome: string
  descricao: string | null
  modalidade_id: string | null
  valor_min: number | null
  valor_max: number | null
  ativa: boolean
  criado_em: string
  documentos_padrao?: DocumentoPadrao[]
}

export interface RegraDocumentoInsert {
  id?: string
  nome: string
  descricao?: string | null
  modalidade_id?: string | null
  valor_min?: number | null
  valor_max?: number | null
  ativa?: boolean
}

export interface RegraDocumentoUpdate {
  nome?: string
  descricao?: string | null
  modalidade_id?: string | null
  valor_min?: number | null
  valor_max?: number | null
  ativa?: boolean
}

export interface DocumentoPadrao {
  id: string
  regra_id: string
  nome: string
  tipo: string | null
  obrigatorio: boolean
  ordem: number
  template_url: string | null
  criado_em: string
}

export interface DocumentoPadraoInsert {
  id?: string
  regra_id: string
  nome: string
  tipo?: string | null
  obrigatorio?: boolean
  ordem?: number
  template_url?: string | null
}

export interface DocumentoPadraoUpdate {
  nome?: string
  tipo?: string | null
  obrigatorio?: boolean
  ordem?: number
  template_url?: string | null
}

export interface Documento {
  id: string
  requisicao_id: string
  tipo: string | null
  nome_arquivo: string
  url_arquivo: string
  tamanho_bytes: number | null
  versao: number
  versao_atual: boolean
  enviado_por: string | null
  enviado_em: string
}

export interface DocumentoInsert {
  id?: string
  requisicao_id: string
  tipo?: string | null
  nome_arquivo: string
  url_arquivo: string
  tamanho_bytes?: number | null
  versao?: number
  versao_atual?: boolean
  enviado_por?: string | null
}

export interface DocumentoUpdate {
  tipo?: string | null
  nome_arquivo?: string
  url_arquivo?: string
  tamanho_bytes?: number | null
  versao?: number
  versao_atual?: boolean
  enviado_por?: string | null
}

export interface Aprovacao {
  id: string
  requisicao_id: string
  grupo: GrupoAprovacao
  usuario_id: string
  etapa_fluxo_id: string | null
  acao: AcaoAprovacao
  motivo: string | null
  status_resultante: StatusRequisicao | null
  data_decisao: string
  usuario?: Usuario
  etapa_fluxo?: EtapaFluxo
}

export interface AprovacaoInsert {
  id?: string
  requisicao_id: string
  grupo: GrupoAprovacao
  usuario_id: string
  etapa_fluxo_id?: string | null
  acao: AcaoAprovacao
  motivo?: string | null
  status_resultante?: StatusRequisicao | null
}

export interface AprovacaoUpdate {
  grupo?: GrupoAprovacao
  usuario_id?: string
  etapa_fluxo_id?: string | null
  acao?: AcaoAprovacao
  motivo?: string | null
  status_resultante?: StatusRequisicao | null
}

export interface Mensagem {
  id: string
  requisicao_id: string
  usuario_id: string
  papel: PapelUsuario | null
  conteudo: string
  enviado_em: string
  usuario?: Usuario
}

export interface MensagemInsert {
  id?: string
  requisicao_id: string
  usuario_id: string
  papel?: PapelUsuario | null
  conteudo: string
}

export interface MensagemUpdate {
  papel?: PapelUsuario | null
  conteudo?: string
}

export interface AuditLog {
  id: string
  requisicao_id: string | null
  usuario_id: string | null
  acao: string
  detalhes: Json | null
  ip_address: string | null
  criado_em: string
  usuario?: Usuario
}

export interface AuditLogInsert {
  id?: string
  requisicao_id?: string | null
  usuario_id?: string | null
  acao: string
  detalhes?: Json | null
  ip_address?: string | null
}

export interface AuditLogUpdate {
  acao?: string
  detalhes?: Json | null
  ip_address?: string | null
}

export interface SnapshotConfiguracao {
  id: string
  requisicao_id: string
  modalidade_final: string | null
  regras_modalidade_json: Json | null
  regras_documentos_json: Json | null
  campos_formulario_json: Json | null
  fluxo_aprovacao_json: Json | null
  mapeamentos_importacao_json: Json | null
  datas_referencia_json: Json | null
  criado_em: string
}

export interface SnapshotConfiguracaoInsert {
  id?: string
  requisicao_id: string
  modalidade_final?: string | null
  regras_modalidade_json?: Json | null
  regras_documentos_json?: Json | null
  campos_formulario_json?: Json | null
  fluxo_aprovacao_json?: Json | null
  mapeamentos_importacao_json?: Json | null
  datas_referencia_json?: Json | null
}

export interface SnapshotConfiguracaoUpdate {
  modalidade_final?: string | null
  regras_modalidade_json?: Json | null
  regras_documentos_json?: Json | null
  campos_formulario_json?: Json | null
  fluxo_aprovacao_json?: Json | null
  mapeamentos_importacao_json?: Json | null
  datas_referencia_json?: Json | null
}

export interface SnapshotDocumento {
  id: string
  snapshot_id: string
  nome: string
  tipo: string | null
  obrigatorio: boolean | null
  ordem: number | null
  template_url: string | null
}

export interface SnapshotDocumentoInsert {
  id?: string
  snapshot_id: string
  nome: string
  tipo?: string | null
  obrigatorio?: boolean | null
  ordem?: number | null
  template_url?: string | null
}

export interface SnapshotDocumentoUpdate {
  nome?: string
  tipo?: string | null
  obrigatorio?: boolean | null
  ordem?: number | null
  template_url?: string | null
}

export interface ConfiguracaoSistema {
  id: string
  chave: string
  descricao: string | null
  valor_json: Json
  editavel_admin: boolean
  criado_em: string
  atualizado_em: string
}

export interface ConfiguracaoSistemaInsert {
  id?: string
  chave: string
  descricao?: string | null
  valor_json?: Json
  editavel_admin?: boolean
}

export interface ConfiguracaoSistemaUpdate {
  descricao?: string | null
  valor_json?: Json
  editavel_admin?: boolean
}

export interface CampoRequisicaoAdmin {
  id: string
  chave: string
  rotulo: string
  secao: string
  tipo_campo: TipoCampoFormulario
  coluna_schema: string
  descricao_ajuda: string | null
  placeholder: string | null
  obrigatorio: boolean
  visivel: boolean
  editavel_admin: boolean
  editavel_requisitante: boolean
  ativo: boolean
  ordem: number
  opcoes_json: Json | null
  valor_padrao_json: Json | null
  criado_em: string
  atualizado_em: string
}

export interface CampoRequisicaoAdminInsert {
  id?: string
  chave: string
  rotulo: string
  secao: string
  tipo_campo: TipoCampoFormulario
  coluna_schema: string
  descricao_ajuda?: string | null
  placeholder?: string | null
  obrigatorio?: boolean
  visivel?: boolean
  editavel_admin?: boolean
  editavel_requisitante?: boolean
  ativo?: boolean
  ordem?: number
  opcoes_json?: Json | null
  valor_padrao_json?: Json | null
}

export interface CampoRequisicaoAdminUpdate {
  rotulo?: string
  secao?: string
  tipo_campo?: TipoCampoFormulario
  coluna_schema?: string
  descricao_ajuda?: string | null
  placeholder?: string | null
  obrigatorio?: boolean
  visivel?: boolean
  editavel_admin?: boolean
  editavel_requisitante?: boolean
  ativo?: boolean
  ordem?: number
  opcoes_json?: Json | null
  valor_padrao_json?: Json | null
}

export interface FluxoAprovacao {
  id: string
  nome: string
  descricao: string | null
  modalidade_id: string | null
  tipo_rota: TipoRota | null
  ativo: boolean
  ordem: number
  criado_em: string
  atualizado_em: string
  modalidade?: Modalidade
  etapas?: EtapaFluxo[]
}

export interface FluxoAprovacaoInsert {
  id?: string
  nome: string
  descricao?: string | null
  modalidade_id?: string | null
  tipo_rota?: TipoRota | null
  ativo?: boolean
  ordem?: number
}

export interface FluxoAprovacaoUpdate {
  nome?: string
  descricao?: string | null
  modalidade_id?: string | null
  tipo_rota?: TipoRota | null
  ativo?: boolean
  ordem?: number
}

export interface EtapaFluxo {
  id: string
  fluxo_id: string
  nome: string
  descricao: string | null
  papel_responsavel: PapelUsuario
  grupo_aprovacao: GrupoAprovacao
  ordem: number
  paralelo_chave: string | null
  status_entrada: StatusRequisicao
  status_saida_aprovacao: StatusRequisicao | null
  status_saida_recusa: StatusRequisicao
  permite_alterar_modalidade: boolean
  criterios_json: Json | null
  ativa: boolean
  criado_em: string
  atualizado_em: string
}

export interface EtapaFluxoInsert {
  id?: string
  fluxo_id: string
  nome: string
  descricao?: string | null
  papel_responsavel: PapelUsuario
  grupo_aprovacao: GrupoAprovacao
  ordem: number
  paralelo_chave?: string | null
  status_entrada: StatusRequisicao
  status_saida_aprovacao?: StatusRequisicao | null
  status_saida_recusa?: StatusRequisicao
  permite_alterar_modalidade?: boolean
  criterios_json?: Json | null
  ativa?: boolean
}

export interface EtapaFluxoUpdate {
  nome?: string
  descricao?: string | null
  papel_responsavel?: PapelUsuario
  grupo_aprovacao?: GrupoAprovacao
  ordem?: number
  paralelo_chave?: string | null
  status_entrada?: StatusRequisicao
  status_saida_aprovacao?: StatusRequisicao | null
  status_saida_recusa?: StatusRequisicao
  permite_alterar_modalidade?: boolean
  criterios_json?: Json | null
  ativa?: boolean
}

export interface MapeamentoColunaExterna {
  id: string
  nome_mapeamento: string
  origem: OrigemMapeamento
  aba_origem: string | null
  coluna_origem: string
  campo_chave: string
  tipo_conversao: string
  formato_data: string | null
  obrigatorio: boolean
  ativo: boolean
  ordem: number
  observacao: string | null
  criado_em: string
  atualizado_em: string
}

export interface MapeamentoColunaExternaInsert {
  id?: string
  nome_mapeamento: string
  origem?: OrigemMapeamento
  aba_origem?: string | null
  coluna_origem: string
  campo_chave: string
  tipo_conversao?: string
  formato_data?: string | null
  obrigatorio?: boolean
  ativo?: boolean
  ordem?: number
  observacao?: string | null
}

export interface MapeamentoColunaExternaUpdate {
  nome_mapeamento?: string
  origem?: OrigemMapeamento
  aba_origem?: string | null
  coluna_origem?: string
  campo_chave?: string
  tipo_conversao?: string
  formato_data?: string | null
  obrigatorio?: boolean
  ativo?: boolean
  ordem?: number
  observacao?: string | null
}

export interface SnapshotFluxoEtapa {
  id: string
  snapshot_id: string
  nome: string
  papel_responsavel: PapelUsuario
  grupo_aprovacao: GrupoAprovacao
  ordem: number
  status_entrada: StatusRequisicao
  status_saida_aprovacao: StatusRequisicao | null
  ativa: boolean
}

export interface SnapshotFluxoEtapaInsert {
  id?: string
  snapshot_id: string
  nome: string
  papel_responsavel: PapelUsuario
  grupo_aprovacao: GrupoAprovacao
  ordem: number
  status_entrada: StatusRequisicao
  status_saida_aprovacao?: StatusRequisicao | null
  ativa?: boolean
}

export interface SnapshotFluxoEtapaUpdate {
  nome?: string
  papel_responsavel?: PapelUsuario
  grupo_aprovacao?: GrupoAprovacao
  ordem?: number
  status_entrada?: StatusRequisicao
  status_saida_aprovacao?: StatusRequisicao | null
  ativa?: boolean
}

export interface Database {
  public: {
    Tables: {
      usuarios: TableDefinition<Usuario>
      areas_requisitantes: TableDefinition<AreaRequisitante>
      modalidades: TableDefinition<Modalidade>
      requisicoes: TableDefinition<Requisicao>
      perguntas_classificacao: TableDefinition<PerguntaClassificacao>
      respostas_classificacao: TableDefinition<RespostaClassificacao>
      regras_modalidade: TableDefinition<RegraModalidade>
      regras_documentos: TableDefinition<RegraDocumento>
      documentos_padrao: TableDefinition<DocumentoPadrao>
      documentos: TableDefinition<Documento>
      aprovacoes: TableDefinition<Aprovacao>
      mensagens: TableDefinition<Mensagem>
      audit_logs: TableDefinition<AuditLog>
      snapshot_configuracao: TableDefinition<SnapshotConfiguracao>
      snapshot_documentos: TableDefinition<SnapshotDocumento>
      configuracoes_sistema: TableDefinition<ConfiguracaoSistema>
      campos_requisicao_admin: TableDefinition<CampoRequisicaoAdmin>
      fluxos_aprovacao: TableDefinition<FluxoAprovacao>
      etapas_fluxo: TableDefinition<EtapaFluxo>
      mapeamentos_colunas_externas: TableDefinition<MapeamentoColunaExterna>
      snapshot_fluxo_etapas: TableDefinition<SnapshotFluxoEtapa>
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      papel_usuario: PapelUsuario
      status_requisicao: StatusRequisicao
      acao_aprovacao: AcaoAprovacao
      tipo_campo_formulario: TipoCampoFormulario
      origem_mapeamento: OrigemMapeamento
    }
    CompositeTypes: Record<string, never>
  }
}

export const STATUS_LABELS: Record<StatusRequisicao, string> = {
  RASCUNHO: 'Rascunho',
  EM_APROVACAO: 'Em aprovacao',
  EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA: 'Aprovacao da chefia (compra direta)',
  EM_APROVACAO_CHEFE_LICITACAO: 'Aprovacao da chefia (licitacao)',
  APROVADO_COMPRADORES_CONTRATOS: 'Aprovado por compradores e contratos',
  RECUSADO: 'Recusado',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDO: 'Concluido',
  CANCELADO: 'Cancelado',
}

export const STATUS_COLORS: Record<StatusRequisicao, string> = {
  RASCUNHO: 'bg-stone-100 text-stone-600',
  EM_APROVACAO: 'bg-amber-100 text-amber-800',
  EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA: 'bg-amber-100 text-amber-800',
  EM_APROVACAO_CHEFE_LICITACAO: 'bg-amber-100 text-amber-800',
  APROVADO_COMPRADORES_CONTRATOS: 'bg-emerald-100 text-emerald-800',
  RECUSADO: 'bg-red-100 text-red-800',
  EM_ANDAMENTO: 'bg-blue-100 text-blue-800',
  CONCLUIDO: 'bg-emerald-100 text-emerald-800',
  CANCELADO: 'bg-stone-100 text-stone-500 line-through',
}

export const PAPEL_LABELS: Record<PapelUsuario, string> = {
  REQUISITANTE: 'Requisitante',
  GRUPO_COMPRADORES: 'Grupo Compradores',
  GRUPO_CONTRATOS: 'Grupo Contratos',
  GERENTE_GAQ: 'Gerente GAQ',
  CHEFE: 'Chefe',
  CHEFE_COMPRA_DIRETA: 'Chefe de Compra Direta',
  CHEFE_LICITACAO: 'Chefe de Licitacao',
  ADMIN: 'Administrador',
}

export const TIPO_CAMPO_LABELS: Record<TipoCampoFormulario, string> = {
  TEXT: 'Texto curto',
  TEXTAREA: 'Texto longo',
  DATE: 'Data',
  NUMBER: 'Numero',
  CURRENCY: 'Moeda',
  BOOLEAN: 'Sim ou nao',
  SELECT: 'Selecao',
}
