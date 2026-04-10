-- ============================================================================
-- GAQ Demandas - Extensões do Schema
-- Novos campos, tabelas admin, fluxos de aprovação e mapeamentos
-- ============================================================================

-- Novos ENUMs
CREATE TYPE tipo_campo_formulario AS ENUM (
  'TEXT', 'TEXTAREA', 'DATE', 'NUMBER', 'CURRENCY', 'BOOLEAN', 'SELECT'
);

CREATE TYPE origem_mapeamento AS ENUM (
  'EXCEL', 'IMPORTACAO_MANUAL', 'API_EXTERNA'
);

-- ============================================================================
-- Novos campos na tabela requisicoes
-- ============================================================================

ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS numero_sd TEXT;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS abertura_sd DATE;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS fechamento_sd DATE;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS centro_custo TEXT;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS unidade_solicitante TEXT;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS fonte_recurso TEXT;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS prazo_execucao_dias INTEGER;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS observacoes_internas TEXT;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS dados_planilha JSONB DEFAULT '{}';
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS fluxo_aprovacao_id UUID;
ALTER TABLE requisicoes ADD COLUMN IF NOT EXISTS ordem_fluxo_atual INTEGER DEFAULT 1;

-- Novos campos na tabela aprovacoes
ALTER TABLE aprovacoes ADD COLUMN IF NOT EXISTS etapa_fluxo_id UUID;
ALTER TABLE aprovacoes ADD COLUMN IF NOT EXISTS status_resultante TEXT;

-- Novos campos na tabela snapshot_configuracao
ALTER TABLE snapshot_configuracao ADD COLUMN IF NOT EXISTS campos_formulario_json JSONB;
ALTER TABLE snapshot_configuracao ADD COLUMN IF NOT EXISTS fluxo_aprovacao_json JSONB;
ALTER TABLE snapshot_configuracao ADD COLUMN IF NOT EXISTS mapeamentos_importacao_json JSONB;
ALTER TABLE snapshot_configuracao ADD COLUMN IF NOT EXISTS datas_referencia_json JSONB;

-- ============================================================================
-- Configurações do Sistema (parametrização global)
-- ============================================================================

CREATE TABLE configuracoes_sistema (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT UNIQUE NOT NULL,
  descricao TEXT,
  valor_json JSONB NOT NULL DEFAULT '{}',
  editavel_admin BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER trg_configuracoes_updated
  BEFORE UPDATE ON configuracoes_sistema
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

-- ============================================================================
-- Campos do Formulário (admin sem código)
-- ============================================================================

CREATE TABLE campos_requisicao_admin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT UNIQUE NOT NULL,
  rotulo TEXT NOT NULL,
  secao TEXT NOT NULL DEFAULT 'dados_basicos',
  tipo_campo tipo_campo_formulario NOT NULL DEFAULT 'TEXT',
  coluna_schema TEXT NOT NULL,
  descricao_ajuda TEXT,
  placeholder TEXT,
  obrigatorio BOOLEAN DEFAULT FALSE,
  visivel BOOLEAN DEFAULT TRUE,
  editavel_admin BOOLEAN DEFAULT TRUE,
  editavel_requisitante BOOLEAN DEFAULT TRUE,
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER DEFAULT 0,
  opcoes_json JSONB,
  valor_padrao_json JSONB,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER trg_campos_updated
  BEFORE UPDATE ON campos_requisicao_admin
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

-- ============================================================================
-- Fluxos de Aprovação (roteamento dinâmico)
-- ============================================================================

CREATE TABLE fluxos_aprovacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  modalidade_id UUID REFERENCES modalidades(id),
  tipo_rota TEXT CHECK (tipo_rota IN ('NEGOCIACAO_DIRETA', 'LICITACAO')),
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER DEFAULT 0,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER trg_fluxos_updated
  BEFORE UPDATE ON fluxos_aprovacao
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TABLE etapas_fluxo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fluxo_id UUID NOT NULL REFERENCES fluxos_aprovacao(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  descricao TEXT,
  papel_responsavel papel_usuario NOT NULL,
  grupo_aprovacao TEXT NOT NULL CHECK (grupo_aprovacao IN ('COMPRADORES', 'CONTRATOS', 'CHEFE', 'GERENTE_GAQ')),
  ordem INTEGER NOT NULL DEFAULT 0,
  paralelo_chave TEXT, -- etapas com mesma chave são paralelas
  status_entrada TEXT NOT NULL DEFAULT 'EM_APROVACAO',
  status_saida_aprovacao TEXT,
  status_saida_recusa TEXT NOT NULL DEFAULT 'RECUSADO',
  permite_alterar_modalidade BOOLEAN DEFAULT FALSE,
  criterios_json JSONB,
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER trg_etapas_updated
  BEFORE UPDATE ON etapas_fluxo
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

-- FK para requisicoes -> fluxos
ALTER TABLE requisicoes
  ADD CONSTRAINT fk_requisicoes_fluxo
  FOREIGN KEY (fluxo_aprovacao_id) REFERENCES fluxos_aprovacao(id);

-- FK para aprovacoes -> etapas
ALTER TABLE aprovacoes
  ADD CONSTRAINT fk_aprovacoes_etapa
  FOREIGN KEY (etapa_fluxo_id) REFERENCES etapas_fluxo(id);

-- ============================================================================
-- Mapeamentos de Colunas Externas (importação Excel)
-- ============================================================================

CREATE TABLE mapeamentos_colunas_externas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_mapeamento TEXT NOT NULL,
  origem origem_mapeamento NOT NULL DEFAULT 'EXCEL',
  aba_origem TEXT,
  coluna_origem TEXT NOT NULL,
  campo_chave TEXT NOT NULL,
  tipo_conversao TEXT NOT NULL DEFAULT 'texto',
  formato_data TEXT,
  obrigatorio BOOLEAN DEFAULT FALSE,
  ativo BOOLEAN DEFAULT TRUE,
  ordem INTEGER DEFAULT 0,
  observacao TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER trg_mapeamentos_updated
  BEFORE UPDATE ON mapeamentos_colunas_externas
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

-- ============================================================================
-- Snapshot de Etapas do Fluxo
-- ============================================================================

CREATE TABLE snapshot_fluxo_etapas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL REFERENCES snapshot_configuracao(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  papel_responsavel papel_usuario NOT NULL,
  grupo_aprovacao TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  status_entrada TEXT NOT NULL,
  status_saida_aprovacao TEXT,
  ativa BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- Indexes extras
-- ============================================================================

CREATE INDEX idx_configuracoes_chave ON configuracoes_sistema(chave);
CREATE INDEX idx_campos_chave ON campos_requisicao_admin(chave);
CREATE INDEX idx_campos_ativo ON campos_requisicao_admin(ativo);
CREATE INDEX idx_fluxos_modalidade ON fluxos_aprovacao(modalidade_id);
CREATE INDEX idx_fluxos_tipo_rota ON fluxos_aprovacao(tipo_rota);
CREATE INDEX idx_etapas_fluxo ON etapas_fluxo(fluxo_id);
CREATE INDEX idx_etapas_ordem ON etapas_fluxo(ordem);
CREATE INDEX idx_mapeamentos_ativo ON mapeamentos_colunas_externas(ativo);
CREATE INDEX idx_requisicoes_fluxo ON requisicoes(fluxo_aprovacao_id);

-- ============================================================================
-- RLS para novas tabelas
-- ============================================================================

ALTER TABLE configuracoes_sistema ENABLE ROW LEVEL SECURITY;
ALTER TABLE campos_requisicao_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE fluxos_aprovacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE etapas_fluxo ENABLE ROW LEVEL SECURITY;
ALTER TABLE mapeamentos_colunas_externas ENABLE ROW LEVEL SECURITY;

CREATE POLICY cfg_select ON configuracoes_sistema FOR SELECT USING (true);
CREATE POLICY cfg_all ON configuracoes_sistema FOR ALL USING (true);
CREATE POLICY campos_select ON campos_requisicao_admin FOR SELECT USING (true);
CREATE POLICY campos_all ON campos_requisicao_admin FOR ALL USING (true);
CREATE POLICY fluxos_select ON fluxos_aprovacao FOR SELECT USING (true);
CREATE POLICY fluxos_all ON fluxos_aprovacao FOR ALL USING (true);
CREATE POLICY etapas_select ON etapas_fluxo FOR SELECT USING (true);
CREATE POLICY etapas_all ON etapas_fluxo FOR ALL USING (true);
CREATE POLICY mapeamentos_select ON mapeamentos_colunas_externas FOR SELECT USING (true);
CREATE POLICY mapeamentos_all ON mapeamentos_colunas_externas FOR ALL USING (true);

-- ============================================================================
-- Seed: Fluxos padrão de aprovação
-- ============================================================================

-- Fluxo para Negociação Direta
INSERT INTO fluxos_aprovacao (nome, descricao, tipo_rota, ordem) VALUES
  ('Fluxo Negociação Direta', 'Compradores + Contratos paralelo, depois Chefia Compra Direta', 'NEGOCIACAO_DIRETA', 1);

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, paralelo_chave, status_entrada, status_saida_aprovacao, status_saida_recusa)
  SELECT id, 'Análise Compradores', 'GRUPO_COMPRADORES', 'COMPRADORES', 1, 'paralelo_1', 'EM_APROVACAO', 'APROVADO_COMPRADORES_CONTRATOS', 'RECUSADO'
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Negociação Direta';

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, paralelo_chave, status_entrada, status_saida_aprovacao, status_saida_recusa)
  SELECT id, 'Análise Contratos', 'GRUPO_CONTRATOS', 'CONTRATOS', 1, 'paralelo_1', 'EM_APROVACAO', 'APROVADO_COMPRADORES_CONTRATOS', 'RECUSADO'
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Negociação Direta';

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, status_entrada, status_saida_aprovacao, status_saida_recusa, permite_alterar_modalidade)
  SELECT id, 'Aprovação Chefia Compra Direta', 'CHEFE_COMPRA_DIRETA', 'CHEFE', 2, 'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA', 'EM_ANDAMENTO', 'RECUSADO', TRUE
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Negociação Direta';

-- Fluxo para Licitação
INSERT INTO fluxos_aprovacao (nome, descricao, tipo_rota, ordem) VALUES
  ('Fluxo Licitação', 'Compradores + Contratos paralelo, depois Chefia Licitação', 'LICITACAO', 2);

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, paralelo_chave, status_entrada, status_saida_aprovacao, status_saida_recusa)
  SELECT id, 'Análise Compradores', 'GRUPO_COMPRADORES', 'COMPRADORES', 1, 'paralelo_1', 'EM_APROVACAO', 'APROVADO_COMPRADORES_CONTRATOS', 'RECUSADO'
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Licitação';

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, paralelo_chave, status_entrada, status_saida_aprovacao, status_saida_recusa)
  SELECT id, 'Análise Contratos', 'GRUPO_CONTRATOS', 'CONTRATOS', 1, 'paralelo_1', 'EM_APROVACAO', 'APROVADO_COMPRADORES_CONTRATOS', 'RECUSADO'
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Licitação';

INSERT INTO etapas_fluxo (fluxo_id, nome, papel_responsavel, grupo_aprovacao, ordem, status_entrada, status_saida_aprovacao, status_saida_recusa, permite_alterar_modalidade)
  SELECT id, 'Aprovação Chefia Licitação', 'CHEFE_LICITACAO', 'CHEFE', 2, 'EM_APROVACAO_CHEFE_LICITACAO', 'EM_ANDAMENTO', 'RECUSADO', TRUE
  FROM fluxos_aprovacao WHERE nome = 'Fluxo Licitação';

-- Seed: Configurações padrão do sistema
INSERT INTO configuracoes_sistema (chave, descricao, valor_json) VALUES
  ('abertura_sd_padrao', 'Data padrão de abertura do SD', '{"valor": null}'),
  ('fechamento_sd_padrao', 'Data padrão de fechamento do SD', '{"valor": null}'),
  ('passar_por_contratos_padrao', 'Se requisições passam por contratos por padrão', '{"valor": true}'),
  ('prazo_maximo_dias', 'Prazo máximo em dias para conclusão', '{"valor": 180}');
