import type {
  PlatformConfig,
  QuestionItem,
  StudyMaterial,
  StudyPackage,
} from '../types';

export const DEFAULT_PLATFORM_CONFIG: Omit<PlatformConfig, 'updatedAt'> = {
  pixKey: '',
  pixReceiverName: 'Prof. Aldo Maurício',
  pixBank: 'Configure no Painel do Professor',
  pixWhatsApp: '5596981419718',
  pixEnabled: false,
  pixInstructions:
    'Realize o pagamento via Pix usando a chave exibida acima, anexe o comprovante aqui na plataforma e aguarde a liberação imediata do Prof. Aldo Maurício. Após a aprovação, use sua senha pessoal de download para baixar o PDF ou Word.',
  saturdayMeetUrl: '',
  saturdaySchedule: 'Todos os sábados, das 09h00 às 12h00 (Horário de Macapá/Brasília)',
  saturdayTopic: 'Revisão de Direito Penal, Leis Estaduais do Amapá e Questões Comentadas',
  saturdayLiveActive: false,
};

export const SEED_PACKAGES: Array<Omit<StudyPackage, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'pkg_amapa_essencial',
    title: 'Combo Amapá & Macapá Essencial',
    subtitle: 'Prefeituras, Estado do AP e Legislação Local Direcionada',
    description:
      'Pacote completo com as apostilas de Legislação do Estado do Amapá, Lei Orgânica de Macapá, Direito Administrativo (Lei 14.133/2021) e Língua Portuguesa. Inclui acesso à sala de sábado com o Prof. Aldo Maurício.',
    priceCents: 6990,
    stateFocus: 'AP',
    targetConcursos: 'Prefeitura de Macapá, Governo do Amapá, ALAP, Câmara de Macapá',
    includedMaterialIds: [
      'mat_dir_penal_acao',
      'mat_leg_amapa_macapa',
      'mat_dir_adm_14133',
    ],
    includesSaturdayLive: true,
    active: true,
  },
  {
    id: 'pkg_carreiras_policiais',
    title: 'Pacote Carreiras Policiais & Segurança',
    subtitle: 'PM-AP, PC-AP, Polícia Penal e Guardas Municipais',
    description:
      'Material aprofundado com foco em Direito Penal, Processo Penal (Ação Penal, Perempção, Renúncia, Perdão), Direito Constitucional (Art. 5º e 144) e Legislação Extravagante.',
    priceCents: 9990,
    stateFocus: 'AP / Nacional',
    targetConcursos: 'PM-AP, PC-AP, Polícia Penal AP, Guarda Municipal de Macapá, PRF/PF',
    includedMaterialIds: [
      'mat_dir_penal_acao',
      'mat_dir_const_art5',
      'mat_dir_adm_14133',
    ],
    includesSaturdayLive: true,
    active: true,
  },
  {
    id: 'pkg_tribunais_nacional',
    title: 'Combo Tribunais & Área Administrativa',
    subtitle: 'TJ-AP, TRF-1, TRE-AP, TRT e Ministérios Públicos',
    description:
      'Preparação de alto rendimento para Técnico e Analista com foco nas bancas FGV, Cebraspe e FCC, contemplando Atos Administrativos, Licitações, Direitos Fundamentais e Questões Comentadas.',
    priceCents: 12990,
    stateFocus: 'Nacional',
    targetConcursos: 'TJ-AP, TRE-AP, TRF-1, MP-AP, Tribunais Estaduais',
    includedMaterialIds: [
      'mat_dir_const_art5',
      'mat_dir_adm_14133',
      'mat_portugues_sintaxe',
    ],
    includesSaturdayLive: true,
    active: true,
  },
];

export const SEED_MATERIALS: Array<
  Omit<StudyMaterial, 'createdAt' | 'updatedAt'> & { contentMarkdown: string }
> = [
  {
    id: 'mat_dir_penal_acao',
    title: 'Direito Penal & Processo Penal: Extinção da Punibilidade e Ação Penal',
    subject: 'Direito Penal e Processual Penal',
    targetConcurso: 'PC-AP, PM-AP, Polícia Penal, TJ-AP e Guardas Municipais',
    targetState: 'AP',
    banca: 'FGV / Cebraspe / IDIB',
    summary:
      'Baseado nas aulas presenciais do Prof. Aldo Maurício em Macapá: Perempção, Renúncia, Perdão do Ofendido e Perdão Judicial com quadros comparativos e pegadinhas de prova.',
    lawsIncluded: 'Código Penal (Arts. 100 a 107) e CPP (Arts. 24 a 62)',
    packageId: 'pkg_carreiras_policiais',
    priceCents: 2990,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Direito Penal & Processual Penal — Prof. Aldo Maurício (Macapá/AP)

## Tema Central: Formas de Extinção da Punibilidade na Ação Penal Privada

> **Indicação de Edital:** Altíssima incidência em **PC-AP, PM-AP, Polícia Penal, TJ-AP (Analista/Técnico) e Guardas Municipais**.

### 1. Perempção (Art. 60 do CPP)
- Ocorre apenas na **ação penal privada exclusiva** (não cabe na ação penal privada subsidiária da pública!).
- Configura-se pela inércia do querelante durante o processo (ex.: deixar de promover andamento por mais de 30 dias seguidos, não comparecer a ato sem motivo justificado, ou deixar de formular pedido de condenação nas alegações finais).
- **Atenção de Prova:** Não se aplica à ação penal privada subsidiária da pública, pois nela o Ministério Público retoma a titularidade como parte principal.

### 2. Renúncia ao Direito de Queixa (Art. 104 do CP e Art. 49 do CPP)
- É o ato **unilateral** pelo qual o ofendido abre mão do direito de oferecer queixa-crime.
- Acontece **antes** do oferecimento/recebimento da queixa (fase pré-processual).
- A renúncia em favor de um dos autores a todos aproveita (princípio da indivisibilidade da ação penal privada).

### 3. Perdão do Ofendido (Art. 105 do CP e Arts. 51 a 59 do CPP)
- Acontece **durante o processo** (após o recebimento da queixa-crime).
- É um **ato bilateral**: exige aceitação do querelado para produzir efeitos (se o querelado recusar, o processo continua).
- Concedido a um dos querelados, a todos aproveita, mas não produz efeito quanto ao que o recusar.

### 4. Perdão Judicial (Art. 107, IX e Art. 120 do CP)
- Concedido pelo Juiz nas hipóteses expressamente previstas em lei (ex.: **Homicídio Culposo** — Art. 121, § 5º e **Lesão Corporal Culposa** — Art. 129, § 8º, quando as consequências da infração atingirem o próprio agente de forma tão grave que a sanção penal se torne desnecessária).
- Natureza jurídica da sentença (Súmula 18 do STJ): **declaratória de extinção da punibilidade**, não subsistindo qualquer efeito condenatório.

### Quadro Mnemônico do Prof. Aldo
| Instituto | Momento | Natureza | Cabe na Subsidiária da Pública? |
| :--- | :--- | :--- | :--- |
| **Renúncia** | Antes da ação | Unilateral | Não (MP assume) |
| **Perdão do Ofendido** | Durante o processo | Bilateral | Não |
| **Perempção** | Durante o processo | Sanção por inércia | Não |
| **Perdão Judicial** | Sentença | Ato do Juiz (lei expressa) | Aplica-se a qualquer ação nos casos legais |
`,
  },
  {
    id: 'mat_leg_amapa_macapa',
    title: 'Legislação Estadual do Amapá e Orgânica de Macapá Esquematizada',
    subject: 'Legislação Local e Estatutos',
    targetConcurso: 'Prefeitura de Macapá, Governo do Amapá (SEAD-AP), ALAP',
    targetState: 'AP',
    banca: 'FCC / FGV / IDIB / Cesgranrio',
    summary:
      'Compêndio atualizado da Constituição do Estado do Amapá, Regime Jurídico Único dos Servidores Civis do AP (Lei 0066/1993) e Lei Orgânica do Município de Macapá.',
    lawsIncluded: 'Constituição do AP, Lei Estadual 0066/93 e Lei Orgânica de Macapá',
    packageId: 'pkg_amapa_essencial',
    priceCents: 3490,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Legislação do Amapá & Macapá — Prof. Aldo Maurício

## 1. Regime Jurídico Único do Estado do Amapá (Lei Estadual nº 0066/1993)
- **Formas de Provimento:** Nomeação, Promoção, Readaptação, Reversão, Aproveitamento, Reintegração e Recondução.
- **Posse e Exercício:** Prazos clássicos cobrados em editais estaduais do Amapá; atenção às hipóteses de vacância (exoneração, demissão, promoção, readaptação, aposentadoria, posse em outro cargo inacumulável, falecimento).
- **Estágio Probatório e Estabilidade:** Avaliação de assiduidade, disciplina, capacidade de iniciativa, produtividade e responsabilidade (CF/88 Art. 41: 3 anos de efetivo exercício).

## 2. Lei Orgânica do Município de Macapá
- **Competências Privativas e Comuns do Município:** Educação infantil e ensino fundamental, saúde básica, ordenamento territorial e proteção do patrimônio histórico-cultural (incluindo a orla e Fortaleza de São José).
- **Processo Legislativo Municipal:** Iniciativa privativa do Prefeito (criação de cargos, regime jurídico dos servidores municipais, orçamento) e quórum qualificado para emenda à Lei Orgânica.

## 3. Pontos de Atenção nos Editais do Amapá
- Sempre conferir no edital específico se há cobrança de **História e Geografia do Amapá** associada à organização político-administrativa da Constituição Estadual.
`,
  },
  {
    id: 'mat_dir_adm_14133',
    title: 'Direito Administrativo: Nova Lei de Licitações (14.133/2021) & LIMPE',
    subject: 'Direito Administrativo',
    targetConcurso: 'Todos os Editais Estaduais, Prefeituras, Tribunais e SEFAZ',
    targetState: 'Nacional',
    banca: 'FGV / Cebraspe / Vunesp / FCC',
    summary:
      'Guia completo dos princípios do Art. 37, Atos Administrativos (CO-FI-FO-MO-OB), Poderes da Administração e Nova Lei de Licitações e Contratos.',
    lawsIncluded: 'CF/88 (Arts. 37-41), Lei 14.133/2021 e Lei 9.784/1999',
    packageId: 'pkg_tribunais_nacional',
    priceCents: 2990,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Direito Administrativo Essencial — Prof. Aldo Maurício

## 1. Princípios Expressos (Art. 37, caput, CF/88) — LIMPE
- **L**egalidade: O administrador só faz o que a lei autoriza.
- **I**mpessoalidade: Vedação à promoção pessoal e tratamento isonômico.
- **M**oralidade: Probidade administrativa e boa-fé objetiva.
- **P**ublicidade: Transparência dos atos como condição de eficácia.
- **E**ficiência: Melhor resultado com menor custo e celeridade.

## 2. Atos Administrativos — Requisitos (CO-FI-FO-MO-OB)
- **Competência** (vinculado)
- **Finalidade** (vinculado — sempre o interesse público)
- **Forma** (em regra vinculado)
- **Motivo** (pode ser vinculado ou discricionário — Teoria dos Motivos Determinantes)
- **Objeto** (pode ser vinculado ou discricionário)

## 3. Nova Lei de Licitações (Lei nº 14.133/2021)
- **Modalidades:** Pregão, Concorrência, Concurso, Leilão e **Diálogo Competitivo** (extintas Tomada de Preços e Convite).
- **Fases do Rito Comum:** Preparatória -> Divulgação -> Apresentação de propostas e lances -> Julgamento -> Habilitação -> Recursal -> Homologação.
`,
  },
  {
    id: 'mat_dir_const_art5',
    title: 'Direito Constitucional: Art. 5º, Remédios Constitucionais e Organização do Estado',
    subject: 'Direito Constitucional',
    targetConcurso: 'Tribunais (TJ-AP, TRF-1, TRE), Carreiras Policiais e Administrativas',
    targetState: 'Nacional',
    banca: 'Cebraspe / FGV / FCC',
    summary:
      'Amostra gratuita do Prof. Aldo Maurício: Direitos e Garantias Fundamentais, Habeas Corpus, Mandado de Segurança, Ação Popular e repartição de competências.',
    lawsIncluded: 'Constituição Federal de 1988 (Arts. 5º ao 17 e 18 a 41)',
    packageId: 'pkg_tribunais_nacional',
    priceCents: 0,
    isFree: true,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Direito Constitucional (Amostra Gratuita) — Prof. Aldo Maurício

## Remédios Constitucionais (Art. 5º da CF/88)
1. **Habeas Corpus (LXVIII):** Protege a liberdade de locomoção contra ilegalidade ou abuso de poder. Ação gratuita, não exige advogado.
2. **Habeas Data (LXXII):** Assegura acesso ou retificação de dados relativos à pessoa do impetrante em registros públicos. Exige prévia recusa administrativa (Súmula 2 STJ).
3. **Mandado de Segurança (LXIX):** Protege direito líquido e certo não amparado por HC ou HD. Prazo decadencial de **120 dias** (Lei 12.016/2009).
4. **Mandado de Injunção (LXXI):** Falta de norma regulamentadora que torne inviável o exercício de direitos e liberdades constitucionais.
5. **Ação Popular (LXXIII):** Apenas **cidadão** (título de eleitor em dia) pode propor para anular ato lesivo ao patrimônio público, moralidade, meio ambiente ou patrimônio histórico-cultural.
`,
  },
  {
    id: 'mat_portugues_sintaxe',
    title: 'Língua Portuguesa para Bancas: Sintaxe, Crase, Pontuação e Reescrita',
    subject: 'Língua Portuguesa',
    targetConcurso: 'Comum a 100% dos Concursos do PCI Concursos (Nível Médio e Superior)',
    targetState: 'Nacional',
    banca: 'FGV / Cebraspe / FCC / IDIB',
    summary:
      'Mapa de incidência baseado nas estatísticas do Gran Questões: concordância verbal, regência, emprego obrigatório/proibido da crase e conjunções.',
    lawsIncluded: 'Novo Acordo Ortográfico e Gramática Normativa Aplicada às Bancas',
    packageId: 'pkg_tribunais_nacional',
    priceCents: 2490,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Língua Portuguesa Direcionada — Prof. Aldo Maurício

## Top 4 Tópicos Mais Cobrados (Inspirado nas Estatísticas de Questões)
1. **Emprego da Vírgula e Pontuação:** Nunca separar sujeito do verbo nem verbo do complemento direto. Isolar orações adjetivas explicativas e adjuntos adverbiais deslocados de longa extensão.
2. **Crase (a + a):** Proibida antes de verbo, palavra masculina e pronome indefinido/pessoal. Obrigatória em locuções adverbiais, prepositivas e conjuntivas femininas.
3. **Conjunções Coordenativas e Subordinativas:** Valores semânticos de *conquanto* (concessiva = embora), *porquanto* (explicativa/causal = porque) e *malgrado* (concessiva).
4. **Concordância Verbal e Regência:** Verbos impessoais (*haver* no sentido de existir não vai ao plural; *fazer* indicando tempo decorrido permanece no singular).
`,
  },
  {
    id: 'mat_unifap_ifap_educacao',
    title: 'UNIFAP, IFAP & Universidades: LDB, Lei 8.112/90 e Regimento Institucional',
    subject: 'Legislação Educacional e Universitária',
    targetConcurso: 'UNIFAP (Amapá), IFAP, Professores, Técnicos Administrativos em Educação',
    targetState: 'AP',
    banca: 'CESPE / Cebraspe / FGV / IDIB',
    summary:
      'Material direcionado para editais da UNIFAP, IFAP e Secretarias de Educação: LDB (9.394/96), Regime Jurídico Federal (Lei 8.112/90), PCCTAE e ECA.',
    lawsIncluded: 'LDB (Lei 9.394/1996), Lei 8.112/1990 e Lei 11.091/2005',
    packageId: 'pkg_amapa_essencial',
    priceCents: 3990,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# UNIFAP, IFAP & Educação — Prof. Dr. Aldo Maurício

## O Que Cai na Prova (Baseado nos Editais de Universidades e Institutos)

### 1. Lei de Diretrizes e Bases da Educação (LDB — Lei nº 9.394/1996)
- **Princípios do Ensino (Art. 3º):** Igualdade de condições para acesso e permanência, liberdade de aprender e ensinar, pluralismo de ideias, gestão democrática do ensino público e garantia do padrão de qualidade.
- **Organização da Educação Nacional:** União coordena a política nacional e mantém as Universidades e Institutos Federais (UNIFAP, IFAP); Estados mantêm Ensino Médio; Municípios atuam prioritariamente no Ensino Fundamental e Educação Infantil.
- **Educação Superior e Pesquisa:** Finalidades das universidades (estímulo à criação cultural, desenvolvimento do espírito científico, extensão aberta à comunidade).

### 2. Regime Jurídico dos Servidores Públicos Federais (Lei nº 8.112/1990)
- **Provimento e Vacância:** Nomeação (única forma originária), posse em até **30 dias** da publicação, exercício em até **15 dias** após a posse.
- **Estágio Probatório:** 36 meses para estabilidade (CF/88 Art. 41); fatores avaliados: assiduidade, disciplina, capacidade de iniciativa, produtividade e responsabilidade.
- **Regime Disciplinar (Arts. 116 e 117):** Deveres e proibições clássicas de prova; penalidades: advertência (prescreve em 180 dias), suspensão até 90 dias (prescreve em 2 anos) e demissão (prescreve em 5 anos).

### 3. Ética no Serviço Público Federal (Decreto nº 1.171/1994)
- A função pública exige que a moralidade administrativa não se limite à distinção entre o bem e o mal, devendo ser acrescida da ideia de que o fim é sempre o bem comum.
`,
  },
  {
    id: 'mat_improbidade_abuso',
    title: 'Improbidade Administrativa (14.230/21) & Abuso de Autoridade (13.869/19)',
    subject: 'Legislação Especial Jurídica',
    targetConcurso: 'PC-AP, PM-AP, TJ-AP, MP-AP, Prefeituras e Analistas Jurídicos',
    targetState: 'AP / Nacional',
    banca: 'FGV / Cebraspe / FCC',
    summary:
      'Atualização obrigatória pós-reforma: fim da modalidade culposa na Improbidade Administrativa, novos prazos prescricionais e crimes de Abuso de Autoridade.',
    lawsIncluded: 'Lei 8.429/92 (alt. Lei 14.230/2021) e Lei 13.869/2019',
    packageId: 'pkg_carreiras_policiais',
    priceCents: 3290,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Improbidade & Abuso de Autoridade — Prof. Dr. Aldo Maurício

## 1. Nova Lei de Improbidade Administrativa (Lei 8.429/92 atualizada pela 14.230/21)
- **Exigência de DOLO Específico:** Não existe mais ato de improbidade culposo! O mero exercício da função pública ou divergência interpretativa razoável não configura improbidade.
- **Atos Tipificados:**
  - *Art. 9º (Enriquecimento Ilícito):* Suspensão dos direitos políticos até **14 anos** e multa equivalente ao acréscimo patrimonial.
  - *Art. 10 (Prejuízo ao Erário):* Suspensão dos direitos políticos até **12 anos** (exige perda patrimonial efetiva e dolo).
  - *Art. 11 (Princípios da Administração):* Rol **taxativo**; multa civil de até 24x a remuneração (sem perda da função pública na regra geral).
- **Prescrição:** **8 anos** contados a partir da ocorrência do fato (ou do término do mandato nos casos de infração permanente), com prescrição intercorrente de **4 anos**.

## 2. Lei de Abuso de Autoridade (Lei nº 13.869/2019)
- **Elemento Subjetivo Especial:** Exige finalidade específica de **prejudicar outrem**, **beneficiar a si mesmo ou a terceiro**, ou agir por **mero capricho ou satisfação pessoal** (nunca crime culposo nem crime de hermenêutica).
- **Ação Penal:** Pública incondicionada (com possibilidade de ação penal privada subsidiária da pública no prazo de 6 meses se o MP permanecer inerte).
- **Crimes Mais Cobrados:** Decretar condução coercitiva sem intimação prévia injustificada, algemar preso sem resistência/fundado receio/perigo à integridade física, invadir imóvel sem mandado fora das exceções constitucionais.
`,
  },
  {
    id: 'mat_sus_saude_8080',
    title: 'Saúde Pública & Legislação do SUS: Leis 8.080/90, 8.142/90 e CF/88',
    subject: 'Legislação do SUS',
    targetConcurso: 'Hospitais, EBSERH, Prefeituras (Macapá/AP) e Secretarias de Saúde',
    targetState: 'AP / Nacional',
    banca: 'IBFC / FGV / Cebraspe / IDIB',
    summary:
      'Tudo que cai nas provas de Saúde e Enfermagem: Princípios Doutrinários e Organizativos do SUS, Controle Social (Conselhos e Conferências) e Decreto 7.508/11.',
    lawsIncluded: 'CF/88 (Arts. 196-200), Lei 8.080/1990 e Lei 8.142/1990',
    packageId: 'pkg_amapa_essencial',
    priceCents: 2990,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Legislação do SUS — Prof. Aldo Maurício

## 1. Saúde na Constituição Federal (Arts. 196 a 200)
- Saúde é **direito de todos e dever do Estado**, garantido mediante políticas sociais e econômicas.
- A iniciativa privada participa do SUS de forma **complementar** (preferência às entidades filantrópicas e sem fins lucrativos).

## 2. Lei nº 8.080/1990 — Princípios e Diretrizes
- **Doutrinários (Éticos):** **U**niversalidade, **I**ntegralidade e **E**quidade (lembre: UIE).
- **Organizativos:** Descentralização com direção única em cada esfera, Regionalização e Hierarquização, Participação da Comunidade.
- **Vigilância Epidemiológica vs. Sanitária:** Epidemiológica acompanha mudanças nos fatores determinantes para recomendar medidas de controle de doenças; Sanitária elimina, diminui ou previne riscos à saúde em bens, produtos e serviços.

## 3. Lei nº 8.142/1990 — Controle Social e Transferências
- **Conferência de Saúde:** Reúne-se a cada **4 anos** para avaliar a situação de saúde e propor diretrizes.
- **Conselho de Saúde:** Caráter **permanente e deliberativo**, composição paritária (**50% usuários**, 25% trabalhadores da saúde, 25% gestores/prestadores).
`,
  },
  {
    id: 'mat_tributario_lrf',
    title: 'Direito Tributário, Financeiro & LRF (LC 101/2000) para Fiscais e Contadores',
    subject: 'Direito Tributário e Financeiro',
    targetConcurso: 'SEFAZ, ISS Prefeituras, Controladorias, Tribunais de Contas (TCE)',
    targetState: 'Nacional',
    banca: 'FGV / FCC / Cebraspe',
    summary:
      'Limitações Constitucionais ao Poder de Tributar, Espécies Tributárias, CTN (Obrigação e Crédito Tributário), Despesa com Pessoal e Limites da LRF.',
    lawsIncluded: 'CF/88 (Arts. 145-169), CTN (Lei 5.172/66) e LRF (LC 101/2000)',
    packageId: 'pkg_tribunais_nacional',
    priceCents: 4490,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Tributário & Lei de Responsabilidade Fiscal — Prof. Dr. Aldo Maurício

## 1. Princípios Tributários e Limitações ao Poder de Tributar (CF/88, Art. 150)
- **Legalidade Tributária:** Exige lei para instituir ou majorar tributos (exceções de alíquota por decreto: II, IE, IPI, IOF).
- **Anterioridade Anual vs. Nonagesimal (Noventena):** Atenção às exceções que entram em vigor imediatamente (II, IE, IOF, Empréstimo Compulsório de Guerra/Calamidade e Imposto Extraordinário de Guerra).
- **Imunidades Recíprocas:** Vedado instituir imposto sobre patrimônio, renda ou serviços dos demais entes federativos (extensiva às autarquias e fundações públicas nas finalidades essenciais).

## 2. Crédito Tributário no CTN (Arts. 151, 156 e 175)
- **Suspensão da Exigibilidade (MO-DE-RE-CO-PA):** Moratória, Depósito integral, Reclamações/Recursos administrativos, Concessão de liminar/tutela, Parcelamento.
- **Extinção:** Pagamento, Compensação, Transação, Remissão, Prescrição e Decadência (5 anos).
- **Exclusão:** Isenção e Anistia (não dispensam obrigações acessórias!).

## 3. Lei de Responsabilidade Fiscal (LC 101/2000) — Limites de Pessoal (% RCL)
- **União:** 50% · **Estados:** 60% · **Municípios:** 60% (54% Executivo / 6% Legislativo).
- **Limites de Alerta e Prudencial:** 90% (alerta do Tribunal de Contas) e **95%** (prudencial — veda criação de cargos, reajustes e horas extras, salvo saúde/educação/segurança por lei).
`,
  },
  {
    id: 'mat_rlm_informatica_etica',
    title: 'Raciocínio Lógico, Informática & Governança de Dados para Bancas',
    subject: 'Conhecimentos Básicos de Editais',
    targetConcurso: 'Concursos Municipais, Estaduais (AP), Bancos e Órgãos Federais',
    targetState: 'Nacional',
    banca: 'FGV / Cebraspe / IDIB / Cesgranrio',
    summary:
      'Tabela-verdade, negação e equivalência lógica (Leis de De Morgan), Segurança da Informação (Phishing, Ransomware), LGPD (Lei 13.709/18) e Pacote Office.',
    lawsIncluded: 'LGPD (Lei nº 13.709/2018), Lei de Acesso à Informação (12.527/2011)',
    packageId: 'pkg_amapa_essencial',
    priceCents: 2490,
    isFree: false,
    fileType: 'both',
    active: true,
    contentMarkdown: `# Raciocínio Lógico, Informática & LGPD — Prof. Aldo Maurício

## 1. Raciocínio Lógico — Equivalências e Negações Mais Cobradas
- **Negação do "Se P, então Q" (MANÉ):** **MA**ntém a primeira **N**ega a segunda -> **P e não Q** ($P \\land \\neg Q$).
- **Equivalências do "Se P, então Q":**
  1. Contrapositiva: **Se não Q, então não P** ($\\neg Q \\rightarrow \\neg P$).
  2. Disjuntiva (NEYMAR): **N**ega a primeira, **E**u troco por **OU**, **MA**ntém a segunda -> **não P ou Q** ($\\neg P \\lor Q$).
- **Leis de De Morgan:** Negação de $(P \\land Q)$ é $(\\neg P \\lor \\neg Q)$; Negação de $(P \\lor Q)$ é $(\\neg P \\land \\neg Q)$.

## 2. Segurança da Informação & LGPD (Lei nº 13.709/2018)
- **Princípios de Segurança:** Confidencialidade, Integridade, Disponibilidade e Autenticidade (CIDA).
- **Ameaças:** *Ransomware* (sequestra dados por criptografia e exige resgate), *Phishing* (engenharia social via página/e-mail falso), *Worm* (autorreplicante pela rede sem precisar de hospedeiro).
- **LGPD:** Dados pessoais sensíveis exigem tutela reforçada (origem racial/étnica, convicção religiosa, opinião política, saúde, dado genético/biométrico).
`,
  },
];

export const SEED_QUESTIONS: Array<Omit<QuestionItem, 'createdAt'>> = [
  {
    id: 'q_penal_perempcao_01',
    subject: 'Direito Processual Penal',
    topic: 'Ação Penal Privada e Perempção',
    recommendedFor: 'Indicado para PC-AP, PM-AP, Polícia Penal e TJ-AP (Editais de Segurança e Tribunais)',
    banca: 'FGV',
    year: 2025,
    statement:
      'Em ação penal privada subsidiária da pública, iniciada pelo ofendido diante da inércia do Ministério Público, o querelante deixou de promover o andamento do processo por mais de 30 dias seguidos. Diante dessa situação, nos termos do Código de Processo Penal e da jurisprudência consolidada, deve o juiz:',
    options: [
      'Declarar a perempção e extinguir a punibilidade do querelado.',
      'Intimar o Ministério Público para que retome a ação como parte principal, pois não cabe perempção na subsidiária.',
      'Aplicar o perdão do ofendido de forma tácita.',
      'Decretar a renúncia ao direito de queixa.',
    ],
    correctIndex: 1,
    commentary:
      'Conforme ensinado pelo Prof. Aldo Maurício (quadro da aula de Macapá): a perempção só cabe na ação penal privada exclusiva. Na ação penal privada subsidiária da pública, se o querelante for negligente, o MP retoma a ação como parte principal (Art. 29 do CPP).',
  },
  {
    id: 'q_penal_perdao_02',
    subject: 'Direito Penal',
    topic: 'Perdão do Ofendido vs. Renúncia vs. Perdão Judicial',
    recommendedFor: 'Indicado para PC-AP, Guardas Municipais e Analista Judiciário (TJ-AP / TRF)',
    banca: 'Cebraspe',
    year: 2025,
    statement:
      'No que tange às causas extintivas da punibilidade, assinale a alternativa que diferencia corretamente o perdão do ofendido do perdão judicial:',
    options: [
      'O perdão do ofendido ocorre antes do processo e independe de aceitação do réu.',
      'O perdão judicial é ato bilateral que exige anuência do querelado no homicídio doloso.',
      'O perdão do ofendido acontece durante o processo e é ato bilateral; já o perdão judicial cabe em casos expressos em lei, como homicídio culposo e lesão corporal culposa.',
      'Ambos só podem ser aplicados em crimes de ação penal pública incondicionada.',
    ],
    correctIndex: 2,
    commentary:
      'Perfeito! A renúncia ocorre antes da queixa (unilateral). O perdão do ofendido ocorre durante o processo e é ato bilateral (precisa da aceitação do querelado). Já o perdão judicial é concedido pelo juiz nos casos expressos em lei, como homicídio culposo e lesão corporal culposa.',
  },
  {
    id: 'q_adm_14133_03',
    subject: 'Direito Administrativo',
    topic: 'Nova Lei de Licitações (Lei 14.133/2021)',
    recommendedFor: 'Indicado para Prefeituras (Macapá/Santana), SEAD-AP, SEFAZ e Tribunais',
    banca: 'FCC',
    year: 2025,
    statement:
      'De acordo com a Lei nº 14.133/2021 (Nova Lei de Licitações e Contratos Administrativos), NÃO constitui modalidade de licitação prevista expressamente no art. 28:',
    options: [
      'Pregão.',
      'Diálogo competitivo.',
      'Tomada de preços.',
      'Leilão.',
    ],
    correctIndex: 2,
    commentary:
      'A Lei 14.133/2021 extinguiu as modalidades Carta Convite e Tomada de Preços (da antiga Lei 8.666/93) e criou o Diálogo Competitivo. As 5 modalidades vigentes são: Pregão, Concorrência, Concurso, Leilão e Diálogo Competitivo.',
  },
  {
    id: 'q_const_remedios_04',
    subject: 'Direito Constitucional',
    topic: 'Direitos Fundamentais e Remédios Constitucionais (Art. 5º)',
    recommendedFor: 'Indicado para todos os editais de Nível Médio e Superior (AP e Nacional)',
    banca: 'IDIB',
    year: 2025,
    statement:
      'Para anular ato lesivo ao patrimônio público ou de entidade de que o Estado participe, à moralidade administrativa, ao meio ambiente e ao patrimônio histórico e cultural, a Constituição Federal assegura legitimidade ativa para propor Ação Popular:',
    options: [
      'A qualquer pessoa física residente no Brasil, inclusive estrangeiro.',
      'Exclusivamente ao Ministério Público e à Defensoria Pública.',
      'A qualquer cidadão, ficando o autor, salvo comprovada má-fé, isento de custas judiciais e do ônus da sucumbência.',
      'Apenas a partidos políticos com representação no Congresso Nacional.',
    ],
    correctIndex: 2,
    commentary:
      'Art. 5º, LXXIII da CF/88: Qualquer CIDADÃO (brasileiro no pleno gozo dos direitos políticos) é parte legítima para propor ação popular, ficando isento de custas e sucumbência salvo comprovada má-fé.',
  },
  {
    id: 'q_port_crase_05',
    subject: 'Língua Portuguesa',
    topic: 'Emprego do Sinal Indicativo de Crase e Regência',
    recommendedFor: 'Indicado para 100% dos editais municipais, estaduais (AP) e federais',
    banca: 'FGV',
    year: 2025,
    statement:
      'Assinale a frase em que o emprego do sinal indicativo de crase está inteiramente de acordo com a norma-padrão da língua portuguesa:',
    options: [
      'Os candidatos do Amapá começaram à estudar o novo edital cedo.',
      'O edital refere-se à normas específicas de Macapá e Santana.',
      'O curso presencial de sábado destina-se à aprovação dos alunos dedicados.',
      'Entregaram os cadernos de questões à todos os presentes.',
    ],
    correctIndex: 2,
    commentary:
      'Em "destina-se à aprovação", há fusão da preposição "a" (exigida por destinar-se) + artigo definido "a" (aprovação). Na letra A há verbo ("estudar"); na B há "à" singular antes de plural ("normas"); na D há pronome indefinido ("todos").',
  },
];
