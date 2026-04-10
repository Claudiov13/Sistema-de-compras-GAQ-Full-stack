-- ============================================================================
-- GAQ Demandas - Configuracao administrativa, roteamento e integracao externa
-- ============================================================================

CREATE TYPE tipo_campo_formulario AS ENUM (
  'TEXT',
  'TEXTAREA',
  'DATE',
  'NUMBER',
  'CURRENCY',
  'BOOLEAN',
  'SELECT'
);

CREATE TYPE origem_mapeamento AS ENUM (
  'EXCEL',
  'IMPORTACAO_MANUAL',
  'API_EXTERNA'
);

CREATE TABLE configuracoes_sistema (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT NOT NULL UNIQUE,
  descricao TEXT,
  valor_json JSONB NOT NULL DEFAULT '{}'::JSONB,
  editavel_admin BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE campos_requisicao_admin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT NOT NULL UNIQUE,
  rotulo TEXT NOT NULL,
  secao TEXT NOT NULL,
  tipo_campo tipo_campo_formulario NOT NULL,
  coluna_schema TEXT NOT NULL,
  descricao_ajuda TEXT,
  placeholder TEXT,
  obrigatorio BOOLEAN DEFAULT FALSE,
  visivel BOOLEAN DEFAULT TRUE,
  editavel_admin BOOLEAN DEFAULT TRUE,
  editavel_requisitante BOOLEAN DEFAULT TRUE,
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  opcoes_json JSONB,
  valor_padrao_json JSONB,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE fluxos_aprovacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  modalidade_id UUID REFERENCES modalidades(id),
  tipo_rota TEXT CHECK (tipo_rota IN ('NEGOCIACAO_DIRETA', 'LICITACAO')),
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE etapas_fluxo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fluxo_id UUID NOT NULL REFERENCES fluxos_aprovacao(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  descricao TEXT,
  papel_responsavel papel_usuario NOT NULL,
  grupo_aprovacao TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  paralelo_chave TEXT,
  status_entrada status_requisicao NOT NULL,
  status_saida_aprovacao status_requisicao,
  status_saida_recusa status_requisicao NOT NULL DEFAULT 'RECUSADO',
  permite_alterar_modalidade BOOLEAN DEFAULT FALSE,
  criterios_json JSONB DEFAULT '{}'::JSONB,
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (fluxo_id, ordem, papel_responsavel)
);

CREATE TABLE mapeamentos_colunas_externas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_mapeamento TEXT NOT NULL,
  origem origem_mapeamento NOT NULL DEFAULT 'EXCEL',
  aba_origem TEXT,
  coluna_origem TEXT NOT NULL,
  campo_chave TEXT NOT NULL REFERENCES campos_requisicao_admin(chave),
  tipo_conversao TEXT NOT NULL DEFAULT 'texto',
  formato_data TEXT,
  obrigatorio BOOLEAN DEFAULT FALSE,
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  observacao TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE requisicoes
  ADD COLUMN numero_sd TEXT,
  ADD COLUMN abertura_sd DATE,
  ADD COLUMN fechamento_sd DATE,
  ADD COLUMN centro_custo TEXT,
  ADD COLUMN unidade_solicitante TEXT,
  ADD COLUMN fonte_recurso TEXT,
  ADD COLUMN prazo_execucao_dias INTEGER,
  ADD COLUMN observacoes_internas TEXT,
  ADD COLUMN dados_planilha JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN fluxo_aprovacao_id UUID REFERENCES fluxos_aprovacao(id),
  ADD COLUMN ordem_fluxo_atual INTEGER NOT NULL DEFAULT 1;

ALTER TABLE aprovacoes
  ADD COLUMN etapa_fluxo_id UUID REFERENCES etapas_fluxo(id),
  ADD COLUMN status_resultante status_requisicao;

ALTER TABLE snapshot_configuracao
  ADD COLUMN campos_formulario_json JSONB,
  ADD COLUMN fluxo_aprovacao_json JSONB,
  ADD COLUMN mapeamentos_importacao_json JSONB,
  ADD COLUMN datas_referencia_json JSONB;

CREATE TABLE snapshot_fluxo_etapas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL REFERENCES snapshot_configuracao(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  papel_responsavel papel_usuario NOT NULL,
  grupo_aprovacao TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  status_entrada status_requisicao NOT NULL,
  status_saida_aprovacao status_requisicao,
  ativa BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_campos_requisicao_secao ON campos_requisicao_admin(secao, ordem);
CREATE INDEX idx_fluxos_aprovacao_tipo_rota ON fluxos_aprovacao(tipo_rota);
CREATE INDEX idx_etapas_fluxo_fluxo_ordem ON etapas_fluxo(fluxo_id, ordem);
CREATE INDEX idx_mapeamentos_colunas_ativos ON mapeamentos_colunas_externas(ativo, ordem);
CREATE INDEX idx_requisicoes_fluxo ON requisicoes(fluxo_aprovacao_id, ordem_fluxo_atual);
CREATE INDEX idx_aprovacoes_etapa ON aprovacoes(etapa_fluxo_id);

CREATE TRIGGER trg_configuracoes_sistema_updated
  BEFORE UPDATE ON configuracoes_sistema
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trg_campos_requisicao_admin_updated
  BEFORE UPDATE ON campos_requisicao_admin
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trg_fluxos_aprovacao_updated
  BEFORE UPDATE ON fluxos_aprovacao
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trg_etapas_fluxo_updated
  BEFORE UPDATE ON etapas_fluxo
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trg_mapeamentos_colunas_updated
  BEFORE UPDATE ON mapeamentos_colunas_externas
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

ALTER TABLE configuracoes_sistema ENABLE ROW LEVEL SECURITY;
ALTER TABLE campos_requisicao_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE fluxos_aprovacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE etapas_fluxo ENABLE ROW LEVEL SECURITY;
ALTER TABLE mapeamentos_colunas_externas ENABLE ROW LEVEL SECURITY;
ALTER TABLE snapshot_fluxo_etapas ENABLE ROW LEVEL SECURITY;

CREATE POLICY configuracoes_sistema_select ON configuracoes_sistema
  FOR SELECT USING (true);
CREATE POLICY configuracoes_sistema_insert ON configuracoes_sistema
  FOR INSERT WITH CHECK (true);
CREATE POLICY configuracoes_sistema_update ON configuracoes_sistema
  FOR UPDATE USING (true);

CREATE POLICY campos_requisicao_admin_select ON campos_requisicao_admin
  FOR SELECT USING (true);
CREATE POLICY campos_requisicao_admin_insert ON campos_requisicao_admin
  FOR INSERT WITH CHECK (true);
CREATE POLICY campos_requisicao_admin_update ON campos_requisicao_admin
  FOR UPDATE USING (true);
CREATE POLICY campos_requisicao_admin_delete ON campos_requisicao_admin
  FOR DELETE USING (true);

CREATE POLICY fluxos_aprovacao_select ON fluxos_aprovacao
  FOR SELECT USING (true);
CREATE POLICY fluxos_aprovacao_insert ON fluxos_aprovacao
  FOR INSERT WITH CHECK (true);
CREATE POLICY fluxos_aprovacao_update ON fluxos_aprovacao
  FOR UPDATE USING (true);
CREATE POLICY fluxos_aprovacao_delete ON fluxos_aprovacao
  FOR DELETE USING (true);

CREATE POLICY etapas_fluxo_select ON etapas_fluxo
  FOR SELECT USING (true);
CREATE POLICY etapas_fluxo_insert ON etapas_fluxo
  FOR INSERT WITH CHECK (true);
CREATE POLICY etapas_fluxo_update ON etapas_fluxo
  FOR UPDATE USING (true);
CREATE POLICY etapas_fluxo_delete ON etapas_fluxo
  FOR DELETE USING (true);

CREATE POLICY mapeamentos_colunas_select ON mapeamentos_colunas_externas
  FOR SELECT USING (true);
CREATE POLICY mapeamentos_colunas_insert ON mapeamentos_colunas_externas
  FOR INSERT WITH CHECK (true);
CREATE POLICY mapeamentos_colunas_update ON mapeamentos_colunas_externas
  FOR UPDATE USING (true);
CREATE POLICY mapeamentos_colunas_delete ON mapeamentos_colunas_externas
  FOR DELETE USING (true);

CREATE POLICY snapshot_fluxo_etapas_select ON snapshot_fluxo_etapas
  FOR SELECT USING (true);
CREATE POLICY snapshot_fluxo_etapas_insert ON snapshot_fluxo_etapas
  FOR INSERT WITH CHECK (true);

INSERT INTO configuracoes_sistema (chave, descricao, valor_json) VALUES
  (
    'abertura_sd_padrao',
    'Data padrao de abertura SD aplicada a novas requisicoes quando nao informada.',
    jsonb_build_object('valor', CURRENT_DATE)
  ),
  (
    'fechamento_sd_padrao',
    'Data padrao de fechamento SD aplicada a novas requisicoes quando nao informada.',
    jsonb_build_object('valor', CURRENT_DATE + INTERVAL '30 days')
  ),
  (
    'passar_por_contratos_padrao',
    'Define se novas requisicoes devem passar pelo grupo de contratos por padrao.',
    jsonb_build_object('valor', true)
  ),
  (
    'texto_ajuda_importacao',
    'Mensagem exibida no admin para orientar o mapeamento das colunas oriundas de planilhas.',
    jsonb_build_object('valor', 'Mapeie as colunas da planilha para os campos do schema PostgreSQL/Supabase.')
  );

INSERT INTO campos_requisicao_admin (
  chave,
  rotulo,
  secao,
  tipo_campo,
  coluna_schema,
  descricao_ajuda,
  placeholder,
  obrigatorio,
  visivel,
  editavel_admin,
  editavel_requisitante,
  ordem
) VALUES
  ('area_id', 'Area requisitante', 'dados_basicos', 'SELECT', 'area_id', 'Area que esta originando a demanda.', 'Selecione a area', true, true, true, true, 10),
  ('numero_sd', 'Numero SD', 'dados_basicos', 'TEXT', 'numero_sd', 'Identificador da solicitacao inicial utilizado na origem dos dados.', 'Ex.: SD-2026-0012', false, true, true, true, 20),
  ('abertura_sd', 'Abertura SD', 'dados_basicos', 'DATE', 'abertura_sd', 'Data de abertura SD usada como referencia para novos processos.', '', false, true, true, true, 30),
  ('fechamento_sd', 'Fechamento SD', 'dados_basicos', 'DATE', 'fechamento_sd', 'Data de fechamento SD usada como referencia para novos processos.', '', false, true, true, true, 40),
  ('centro_custo', 'Centro de custo', 'dados_basicos', 'TEXT', 'centro_custo', 'Centro de custo responsavel pela demanda.', 'Informe o centro de custo', false, true, true, true, 50),
  ('unidade_solicitante', 'Unidade solicitante', 'dados_basicos', 'TEXT', 'unidade_solicitante', 'Unidade ou gerencia solicitante.', 'Informe a unidade', false, true, true, true, 60),
  ('fonte_recurso', 'Fonte de recurso', 'dados_basicos', 'TEXT', 'fonte_recurso', 'Fonte orcamentaria associada ao processo.', 'Informe a fonte', false, true, true, true, 70),
  ('objeto', 'Objeto', 'dados_basicos', 'TEXT', 'objeto', 'Descricao resumida da contratacao.', 'Descreva o objeto', true, true, true, true, 80),
  ('detalhamento', 'Detalhamento', 'dados_basicos', 'TEXTAREA', 'detalhamento', 'Detalhamento tecnico da demanda.', 'Detalhe o escopo da contratacao', true, true, true, true, 90),
  ('justificativa', 'Justificativa', 'dados_basicos', 'TEXTAREA', 'justificativa', 'Justificativa institucional da contratacao.', 'Justifique a necessidade', true, true, true, true, 100),
  ('tipo_objeto', 'Tipo de objeto', 'dados_basicos', 'SELECT', 'tipo_objeto', 'Classificacao do tipo de objeto para calculo de modalidade.', '', true, true, true, true, 110),
  ('projeto', 'Projeto', 'dados_basicos', 'TEXT', 'projeto', 'Projeto relacionado a demanda.', 'Informe o projeto', false, true, true, true, 120),
  ('previsao_entrega', 'Previsao de entrega', 'dados_basicos', 'DATE', 'previsao_entrega', 'Data estimada de entrega ou conclusao.', '', true, true, true, true, 130),
  ('valor_estimado', 'Valor estimado', 'dados_basicos', 'CURRENCY', 'valor_estimado', 'Valor esperado da contratacao.', '0,00', false, true, true, true, 140),
  ('observacoes_internas', 'Observacoes internas', 'dados_basicos', 'TEXTAREA', 'observacoes_internas', 'Campo complementar para uso administrativo.', 'Informacoes adicionais', false, true, true, true, 150);

INSERT INTO fluxos_aprovacao (nome, descricao, tipo_rota, ordem) VALUES
  ('Fluxo Negociacao Direta', 'Fluxo padrao para modalidades de negociacao direta.', 'NEGOCIACAO_DIRETA', 10),
  ('Fluxo Licitacao', 'Fluxo padrao para modalidades licitatorias.', 'LICITACAO', 20);

INSERT INTO etapas_fluxo (
  fluxo_id,
  nome,
  descricao,
  papel_responsavel,
  grupo_aprovacao,
  ordem,
  paralelo_chave,
  status_entrada,
  status_saida_aprovacao,
  status_saida_recusa,
  permite_alterar_modalidade
)
SELECT
  fluxo.id,
  etapa.nome,
  etapa.descricao,
  etapa.papel_responsavel,
  etapa.grupo_aprovacao,
  etapa.ordem,
  etapa.paralelo_chave,
  etapa.status_entrada::status_requisicao,
  etapa.status_saida_aprovacao::status_requisicao,
  etapa.status_saida_recusa::status_requisicao,
  etapa.permite_alterar_modalidade
FROM (
  VALUES
    (
      'Fluxo Negociacao Direta',
      'Analise Compradores',
      'Primeira analise do grupo de compradores.',
      'GRUPO_COMPRADORES'::papel_usuario,
      'COMPRADORES',
      1,
      'ANALISE_INICIAL',
      'EM_APROVACAO',
      NULL,
      'RECUSADO',
      false
    ),
    (
      'Fluxo Negociacao Direta',
      'Analise Contratos',
      'Primeira analise do grupo de contratos.',
      'GRUPO_CONTRATOS'::papel_usuario,
      'CONTRATOS',
      1,
      'ANALISE_INICIAL',
      'EM_APROVACAO',
      NULL,
      'RECUSADO',
      false
    ),
    (
      'Fluxo Negociacao Direta',
      'Chefia Compra Direta',
      'Aprovacao final da chefia de compra direta.',
      'CHEFE_COMPRA_DIRETA'::papel_usuario,
      'CHEFE',
      2,
      NULL,
      'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA',
      'EM_ANDAMENTO',
      'RECUSADO',
      true
    ),
    (
      'Fluxo Licitacao',
      'Analise Compradores',
      'Primeira analise do grupo de compradores.',
      'GRUPO_COMPRADORES'::papel_usuario,
      'COMPRADORES',
      1,
      'ANALISE_INICIAL',
      'EM_APROVACAO',
      NULL,
      'RECUSADO',
      false
    ),
    (
      'Fluxo Licitacao',
      'Analise Contratos',
      'Primeira analise do grupo de contratos.',
      'GRUPO_CONTRATOS'::papel_usuario,
      'CONTRATOS',
      1,
      'ANALISE_INICIAL',
      'EM_APROVACAO',
      NULL,
      'RECUSADO',
      false
    ),
    (
      'Fluxo Licitacao',
      'Chefia Licitacao',
      'Aprovacao final da chefia de licitacao.',
      'CHEFE_LICITACAO'::papel_usuario,
      'CHEFE',
      2,
      NULL,
      'EM_APROVACAO_CHEFE_LICITACAO',
      'EM_ANDAMENTO',
      'RECUSADO',
      true
    )
) AS etapa(
  fluxo_nome,
  nome,
  descricao,
  papel_responsavel,
  grupo_aprovacao,
  ordem,
  paralelo_chave,
  status_entrada,
  status_saida_aprovacao,
  status_saida_recusa,
  permite_alterar_modalidade
)
JOIN fluxos_aprovacao fluxo
  ON fluxo.nome = etapa.fluxo_nome;

INSERT INTO mapeamentos_colunas_externas (
  nome_mapeamento,
  origem,
  aba_origem,
  coluna_origem,
  campo_chave,
  tipo_conversao,
  formato_data,
  obrigatorio,
  ordem
) VALUES
  ('Planilha SD - Numero', 'EXCEL', 'Demandas', 'Numero SD', 'numero_sd', 'texto', NULL, false, 10),
  ('Planilha SD - Abertura', 'EXCEL', 'Demandas', 'Abertura SD', 'abertura_sd', 'data', 'dd/MM/yyyy', false, 20),
  ('Planilha SD - Fechamento', 'EXCEL', 'Demandas', 'Fechamento SD', 'fechamento_sd', 'data', 'dd/MM/yyyy', false, 30),
  ('Planilha SD - Centro de Custo', 'EXCEL', 'Demandas', 'Centro de Custo', 'centro_custo', 'texto', NULL, false, 40),
  ('Planilha SD - Unidade', 'EXCEL', 'Demandas', 'Unidade Solicitante', 'unidade_solicitante', 'texto', NULL, false, 50),
  ('Planilha SD - Fonte', 'EXCEL', 'Demandas', 'Fonte de Recurso', 'fonte_recurso', 'texto', NULL, false, 60),
  ('Planilha SD - Objeto', 'EXCEL', 'Demandas', 'Objeto', 'objeto', 'texto', NULL, true, 70),
  ('Planilha SD - Detalhamento', 'EXCEL', 'Demandas', 'Detalhamento', 'detalhamento', 'texto', NULL, true, 80),
  ('Planilha SD - Justificativa', 'EXCEL', 'Demandas', 'Justificativa', 'justificativa', 'texto', NULL, true, 90),
  ('Planilha SD - Valor', 'EXCEL', 'Demandas', 'Valor Estimado', 'valor_estimado', 'currency', NULL, false, 100),
  ('Planilha SD - Previsao', 'EXCEL', 'Demandas', 'Previsao de Entrega', 'previsao_entrega', 'data', 'dd/MM/yyyy', false, 110);
