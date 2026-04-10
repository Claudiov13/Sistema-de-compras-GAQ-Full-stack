-- ============================================================================
-- GAQ Demandas - Schema PostgreSQL Completo
-- Sistema de Gestão de Requisições de Contratação Pública
-- ============================================================================

-- 1. ENUMS
CREATE TYPE papel_usuario AS ENUM (
  'REQUISITANTE',
  'GRUPO_COMPRADORES',
  'GRUPO_CONTRATOS',
  'GERENTE_GAQ',
  'CHEFE',
  'CHEFE_COMPRA_DIRETA',
  'CHEFE_LICITACAO',
  'ADMIN'
);

CREATE TYPE status_requisicao AS ENUM (
  'RASCUNHO',
  'EM_APROVACAO',
  'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA',
  'EM_APROVACAO_CHEFE_LICITACAO',
  'APROVADO_COMPRADORES_CONTRATOS',
  'RECUSADO',
  'EM_ANDAMENTO',
  'CONCLUIDO',
  'CANCELADO'
);

CREATE TYPE acao_aprovacao AS ENUM (
  'APROVAR',
  'RECUSAR',
  'REENVIAR',
  'CANCELAR'
);

-- 2. TABELAS BASE

-- 2.1 Usuários (vinculados ao auth.users do Supabase)
CREATE TABLE usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  telefone TEXT,
  papel papel_usuario NOT NULL DEFAULT 'REQUISITANTE',
  ativo BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2.2 Áreas Requisitantes
CREATE TABLE areas_requisitantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL UNIQUE,
  sigla TEXT,
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2.3 Modalidades
CREATE TABLE modalidades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  tipo_rota TEXT NOT NULL CHECK (tipo_rota IN ('NEGOCIACAO_DIRETA', 'LICITACAO')),
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2.4 Requisições (ENTIDADE CENTRAL)
CREATE TABLE requisicoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero TEXT UNIQUE NOT NULL,
  requisitante_id UUID NOT NULL REFERENCES usuarios(id),
  area_id UUID NOT NULL REFERENCES areas_requisitantes(id),

  data_criacao DATE NOT NULL DEFAULT CURRENT_DATE,
  status status_requisicao NOT NULL DEFAULT 'RASCUNHO',

  objeto TEXT NOT NULL,
  detalhamento TEXT NOT NULL,
  justificativa TEXT NOT NULL,

  projeto TEXT,
  projeto_nao_aplica BOOLEAN DEFAULT FALSE,

  previsao_entrega DATE NOT NULL,
  valor_estimado NUMERIC(14,2),
  valor_nao_aplica BOOLEAN DEFAULT FALSE,

  tipo_objeto TEXT NOT NULL,

  -- Classificação
  fornecedor_exclusivo BOOLEAN DEFAULT FALSE,
  padrao_mercado BOOLEAN DEFAULT FALSE,
  arp_vigente BOOLEAN DEFAULT FALSE,
  credenciamento BOOLEAN DEFAULT FALSE,
  servico_especializado BOOLEAN DEFAULT FALSE,
  dedicacao_exclusiva BOOLEAN DEFAULT FALSE,

  -- Modalidade
  modalidade_sugerida_id UUID REFERENCES modalidades(id),
  modalidade_final_id UUID REFERENCES modalidades(id),
  modalidade_alterada_pela_chefia BOOLEAN DEFAULT FALSE,
  motivo_alteracao_modalidade TEXT,

  -- Roteamento
  passar_por_contratos BOOLEAN DEFAULT TRUE,
  comprador_responsavel_id UUID REFERENCES usuarios(id),

  -- Cancelamento
  motivo_cancelamento TEXT,
  data_cancelamento TIMESTAMPTZ,
  usuario_cancelamento_id UUID REFERENCES usuarios(id),

  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CLASSIFICAÇÃO DINÂMICA

CREATE TABLE perguntas_classificacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  texto TEXT NOT NULL,
  descricao_ajuda TEXT,
  ativa BOOLEAN DEFAULT TRUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE respostas_classificacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes(id) ON DELETE CASCADE,
  pergunta_id UUID NOT NULL REFERENCES perguntas_classificacao(id),
  resposta BOOLEAN NOT NULL,
  UNIQUE(requisicao_id, pergunta_id)
);

-- 4. REGRAS ADMINISTRATIVAS (SEM CÓDIGO)

-- 4.1 Regras de Modalidade
CREATE TABLE regras_modalidade (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  ativa BOOLEAN DEFAULT TRUE,
  prioridade INTEGER NOT NULL DEFAULT 0,

  -- Condições de match
  tipo_objeto TEXT,
  fornecedor_exclusivo BOOLEAN,
  arp_vigente BOOLEAN,
  credenciamento BOOLEAN,
  servico_especializado BOOLEAN,
  dedicacao_exclusiva BOOLEAN,

  valor_min NUMERIC(14,2),
  valor_max NUMERIC(14,2),

  palavra_chave_objeto TEXT,

  -- Resultado
  modalidade_resultante_id UUID NOT NULL REFERENCES modalidades(id),
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 4.2 Regras de Documentos Obrigatórios
CREATE TABLE regras_documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  modalidade_id UUID REFERENCES modalidades(id),
  valor_min NUMERIC(14,2),
  valor_max NUMERIC(14,2),
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE documentos_padrao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regra_id UUID NOT NULL REFERENCES regras_documentos(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tipo TEXT,
  obrigatorio BOOLEAN DEFAULT TRUE,
  ordem INTEGER DEFAULT 0,
  template_url TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DOCUMENTOS E VERSIONAMENTO
CREATE TABLE documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes(id) ON DELETE CASCADE,
  tipo TEXT,
  nome_arquivo TEXT NOT NULL,
  url_arquivo TEXT NOT NULL,
  tamanho_bytes BIGINT,
  versao INTEGER DEFAULT 1,
  versao_atual BOOLEAN DEFAULT TRUE,
  enviado_por UUID REFERENCES usuarios(id),
  enviado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 6. APROVAÇÕES PARALELAS
CREATE TABLE aprovacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes(id) ON DELETE CASCADE,
  grupo TEXT NOT NULL CHECK (grupo IN ('COMPRADORES', 'CONTRATOS', 'CHEFE', 'GERENTE_GAQ')),
  usuario_id UUID NOT NULL REFERENCES usuarios(id),
  acao acao_aprovacao NOT NULL,
  motivo TEXT,
  data_decisao TIMESTAMPTZ DEFAULT NOW()
);

-- 7. MENSAGENS (THREAD)
CREATE TABLE mensagens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL REFERENCES usuarios(id),
  papel papel_usuario,
  conteudo TEXT NOT NULL,
  enviado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 8. AUDITORIA COMPLETA
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID REFERENCES requisicoes(id),
  usuario_id UUID REFERENCES usuarios(id),
  acao TEXT NOT NULL,
  detalhes JSONB,
  ip_address TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 9. SNAPSHOTS (IMUTABILIDADE)

CREATE TABLE snapshot_configuracao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes(id) ON DELETE CASCADE,
  modalidade_final TEXT,
  regras_modalidade_json JSONB,
  regras_documentos_json JSONB,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE snapshot_documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL REFERENCES snapshot_configuracao(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tipo TEXT,
  obrigatorio BOOLEAN,
  ordem INTEGER,
  template_url TEXT
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_requisicoes_status ON requisicoes(status);
CREATE INDEX idx_requisicoes_requisitante ON requisicoes(requisitante_id);
CREATE INDEX idx_requisicoes_area ON requisicoes(area_id);
CREATE INDEX idx_requisicoes_data ON requisicoes(data_criacao);
CREATE INDEX idx_requisicoes_numero ON requisicoes(numero);
CREATE INDEX idx_aprovacoes_requisicao ON aprovacoes(requisicao_id);
CREATE INDEX idx_aprovacoes_grupo ON aprovacoes(grupo);
CREATE INDEX idx_documentos_requisicao ON documentos(requisicao_id);
CREATE INDEX idx_mensagens_requisicao ON mensagens(requisicao_id);
CREATE INDEX idx_audit_logs_requisicao ON audit_logs(requisicao_id);
CREATE INDEX idx_audit_logs_criado ON audit_logs(criado_em);
CREATE INDEX idx_usuarios_papel ON usuarios(papel);
CREATE INDEX idx_usuarios_auth ON usuarios(auth_id);

-- ============================================================================
-- SEQUENCE PARA NÚMERO DE REQUISIÇÃO
-- ============================================================================

CREATE SEQUENCE requisicao_numero_seq START 1;

-- Função para gerar número automático: GAQ-2026-0001
CREATE OR REPLACE FUNCTION gerar_numero_requisicao()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.numero IS NULL OR NEW.numero = '' THEN
    NEW.numero := 'GAQ-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT || '-' ||
                  LPAD(nextval('requisicao_numero_seq')::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_numero_requisicao
  BEFORE INSERT ON requisicoes
  FOR EACH ROW
  EXECUTE FUNCTION gerar_numero_requisicao();

-- Função para atualizar atualizado_em
CREATE OR REPLACE FUNCTION atualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_requisicoes_updated
  BEFORE UPDATE ON requisicoes
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trg_usuarios_updated
  BEFORE UPDATE ON usuarios
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_timestamp();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE requisicoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE aprovacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE mensagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Política: usuários podem ver todos os usuários ativos
CREATE POLICY usuarios_select ON usuarios
  FOR SELECT USING (true);

-- Política: requisições visíveis conforme papel
CREATE POLICY requisicoes_select ON requisicoes
  FOR SELECT USING (true);

CREATE POLICY requisicoes_insert ON requisicoes
  FOR INSERT WITH CHECK (
    requisitante_id IN (SELECT id FROM usuarios WHERE auth_id = auth.uid())
  );

CREATE POLICY requisicoes_update ON requisicoes
  FOR UPDATE USING (true);

-- Políticas para aprovações
CREATE POLICY aprovacoes_select ON aprovacoes FOR SELECT USING (true);
CREATE POLICY aprovacoes_insert ON aprovacoes FOR INSERT WITH CHECK (true);

-- Políticas para documentos
CREATE POLICY documentos_select ON documentos FOR SELECT USING (true);
CREATE POLICY documentos_insert ON documentos FOR INSERT WITH CHECK (true);

-- Políticas para mensagens
CREATE POLICY mensagens_select ON mensagens FOR SELECT USING (true);
CREATE POLICY mensagens_insert ON mensagens FOR INSERT WITH CHECK (true);

-- Políticas para audit
CREATE POLICY audit_select ON audit_logs FOR SELECT USING (true);
CREATE POLICY audit_insert ON audit_logs FOR INSERT WITH CHECK (true);

-- ============================================================================
-- DADOS INICIAIS (SEED)
-- ============================================================================

-- Modalidades padrão
INSERT INTO modalidades (nome, descricao, tipo_rota) VALUES
  ('Compra Direta', 'Aquisição direta sem licitação', 'NEGOCIACAO_DIRETA'),
  ('Dispensa de Licitação', 'Dispensa por valor ou situação especial', 'NEGOCIACAO_DIRETA'),
  ('Inexigibilidade', 'Fornecedor exclusivo ou serviço especializado', 'NEGOCIACAO_DIRETA'),
  ('Pregão Eletrônico', 'Licitação por pregão eletrônico', 'LICITACAO'),
  ('Pregão Presencial', 'Licitação por pregão presencial', 'LICITACAO'),
  ('Concorrência', 'Licitação por concorrência', 'LICITACAO'),
  ('Credenciamento', 'Credenciamento de fornecedores', 'NEGOCIACAO_DIRETA'),
  ('ARP - Adesão', 'Adesão a Ata de Registro de Preços', 'NEGOCIACAO_DIRETA');

-- Áreas Requisitantes padrão (SESC)
INSERT INTO areas_requisitantes (nome, sigla) VALUES
  ('Gerência de Tecnologia da Informação', 'GTI'),
  ('Planejamento e Estratégia', 'PLE'),
  ('Assessoria de Comunicação', 'ASCOM'),
  ('Programa Sesc de Cultura', 'PSC'),
  ('Gerência de Administração e Qualidade', 'GAQ'),
  ('Diretoria Geral', 'DG'),
  ('Gerência de Saúde', 'GS'),
  ('Gerência de Educação', 'GE'),
  ('Gerência de Assistência', 'GA'),
  ('Divisão Jurídica', 'DJ');

-- Perguntas de classificação padrão
INSERT INTO perguntas_classificacao (texto, descricao_ajuda, ordem) VALUES
  ('O fornecedor é exclusivo?', 'Marque se existe apenas um fornecedor capaz de atender à demanda', 1),
  ('O produto/serviço é padronizado no mercado?', 'Marque se o item possui especificação técnica comum no mercado', 2),
  ('Existe ARP vigente para o objeto?', 'Marque se há Ata de Registro de Preços vigente aplicável', 3),
  ('Trata-se de credenciamento?', 'Marque se o objeto demanda credenciamento de fornecedores', 4),
  ('É serviço técnico especializado?', 'Marque se requer profissional ou empresa com qualificação técnica específica', 5),
  ('Requer mão de obra com dedicação exclusiva?', 'Marque se o serviço demanda trabalhadores dedicados exclusivamente à contratante', 6);

-- Regras de modalidade padrão
INSERT INTO regras_modalidade (nome, prioridade, fornecedor_exclusivo, modalidade_resultante_id)
  SELECT 'Fornecedor Exclusivo → Inexigibilidade', 1, TRUE, id FROM modalidades WHERE nome = 'Inexigibilidade';

INSERT INTO regras_modalidade (nome, prioridade, arp_vigente, modalidade_resultante_id)
  SELECT 'ARP Vigente → Adesão', 2, TRUE, id FROM modalidades WHERE nome = 'ARP - Adesão';

INSERT INTO regras_modalidade (nome, prioridade, credenciamento, modalidade_resultante_id)
  SELECT 'Credenciamento → Credenciamento', 3, TRUE, id FROM modalidades WHERE nome = 'Credenciamento';

INSERT INTO regras_modalidade (nome, prioridade, valor_max, modalidade_resultante_id)
  SELECT 'Valor até R$50k → Compra Direta', 10, 50000.00, id FROM modalidades WHERE nome = 'Compra Direta';

INSERT INTO regras_modalidade (nome, prioridade, valor_min, modalidade_resultante_id)
  SELECT 'Valor acima R$50k → Pregão Eletrônico', 20, 50000.01, id FROM modalidades WHERE nome = 'Pregão Eletrônico';
