import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import * as cheerio from 'cheerio';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import 'dotenv/config';

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const RECEIPTS_DIR = path.resolve(process.cwd(), 'uploads', 'receipts');
if (!fs.existsSync(RECEIPTS_DIR)) {
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
}

const ADMIN_AUTH_FILE = path.resolve(process.cwd(), 'uploads', '.admin-auth.json');

interface ClaimedAdminRecord {
  username: string;
  salt: string;
  passwordHash: string;
}

interface PersistedAdminAuthState {
  sessionSecret: string;
  claimedAdmin: ClaimedAdminRecord | null;
}

function loadOrInitAdminAuthState(): PersistedAdminAuthState {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8'));
      if (raw && typeof raw.sessionSecret === 'string' && raw.sessionSecret.length >= 32) {
        return {
          sessionSecret: raw.sessionSecret,
          claimedAdmin:
            raw.claimedAdmin &&
            typeof raw.claimedAdmin.username === 'string' &&
            typeof raw.claimedAdmin.salt === 'string' &&
            typeof raw.claimedAdmin.passwordHash === 'string'
              ? raw.claimedAdmin
              : null,
        };
      }
    }
  } catch {
    // Re-create clean persisted state if corrupted
  }
  const initial: PersistedAdminAuthState = {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    claimedAdmin: null,
  };
  try {
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(initial), { mode: 0o600 });
  } catch {
    // Ignore disk write failure on read-only FS
  }
  return initial;
}

function saveClaimedAdminState(secret: string, record: ClaimedAdminRecord | null) {
  try {
    fs.writeFileSync(
      ADMIN_AUTH_FILE,
      JSON.stringify({ sessionSecret: secret, claimedAdmin: record }),
      { mode: 0o600 }
    );
  } catch {
    // Ignore disk write failure
  }
}

const persistedAdminAuth = loadOrInitAdminAuthState();
const RUNTIME_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || persistedAdminAuth.sessionSecret;

let claimedAdmin: ClaimedAdminRecord | null = persistedAdminAuth.claimedAdmin;

function sha256Equal(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getEnvAdminConfig() {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
  const envUsername = process.env.ADMIN_USERNAME?.trim() || '';
  return { envPasscode, envUsername };
}

function signAdminToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ sub: username, role: 'admin', exp: expiresAt })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(authHeader?: string): { username: string; exp: number } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!sha256Equal(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      !parsed ||
      parsed.role !== 'admin' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { username: parsed.sub, exp: parsed.exp };
  } catch {
    return null;
  }
}

function requireAdminBearer(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const verified = verifyAdminToken(req.headers.authorization);
  if (!verified) {
    return res.status(401).json({ error: 'Sessão de administrador necessária.' });
  }
  return next();
}

interface ConcursoCacheEntry {
  timestamp: number;
  data: {
    uf: string;
    stateName: string;
    pciUrl: string;
    source: 'pci-live' | 'gemini-grounding';
    concursos: Array<{
      id: string;
      title: string;
      organ: string;
      state: string;
      city?: string;
      vacancies: string;
      salary: string;
      education: string;
      deadline: string;
      status: string;
      link: string;
      previewSummary: string;
      mainLaws: string[];
      subjectsPreview: string[];
    }>;
  };
}

const concursosCache = new Map<string, ConcursoCacheEntry>();
const CACHE_TTL_MS = 15 * 60 * 1000;

const STATE_PCI_MAP: Record<string, { name: string; slug: string; regionSlug: string }> = {
  MACAPA: { name: 'Macapá (AP)', slug: 'macapa-ap', regionSlug: 'norte' },
  AP: { name: 'Amapá', slug: 'amapa', regionSlug: 'norte' },
  NACIONAL: { name: 'Nacional / Órgãos Federais', slug: 'nacional', regionSlug: 'nacional' },
  PA: { name: 'Pará', slug: 'para', regionSlug: 'norte' },
  AM: { name: 'Amazonas', slug: 'amazonas', regionSlug: 'norte' },
  RR: { name: 'Roraima', slug: 'roraima', regionSlug: 'norte' },
  AC: { name: 'Acre', slug: 'acre', regionSlug: 'norte' },
  RO: { name: 'Rondônia', slug: 'rondonia', regionSlug: 'norte' },
  TO: { name: 'Tocantins', slug: 'tocantins', regionSlug: 'norte' },
  DF: { name: 'Distrito Federal', slug: 'distrito-federal', regionSlug: 'centrooeste' },
  GO: { name: 'Goiás', slug: 'goias', regionSlug: 'centrooeste' },
  MT: { name: 'Mato Grosso', slug: 'mato-grosso', regionSlug: 'centrooeste' },
  MS: { name: 'Mato Grosso do Sul', slug: 'mato-grosso-do-sul', regionSlug: 'centrooeste' },
  SP: { name: 'São Paulo', slug: 'sao-paulo', regionSlug: 'sudeste' },
  RJ: { name: 'Rio de Janeiro', slug: 'rio-de-janeiro', regionSlug: 'sudeste' },
  MG: { name: 'Minas Gerais', slug: 'minas-gerais', regionSlug: 'sudeste' },
  ES: { name: 'Espírito Santo', slug: 'espirito-santo', regionSlug: 'sudeste' },
  BA: { name: 'Bahia', slug: 'bahia', regionSlug: 'nordeste' },
  CE: { name: 'Ceará', slug: 'ceara', regionSlug: 'nordeste' },
  PE: { name: 'Pernambuco', slug: 'pernambuco', regionSlug: 'nordeste' },
  MA: { name: 'Maranhão', slug: 'maranhao', regionSlug: 'nordeste' },
  PI: { name: 'Piauí', slug: 'piaui', regionSlug: 'nordeste' },
  RN: { name: 'Rio Grande do Norte', slug: 'rio-grande-do-norte', regionSlug: 'nordeste' },
  PB: { name: 'Paraíba', slug: 'paraiba', regionSlug: 'nordeste' },
  AL: { name: 'Alagoas', slug: 'alagoas', regionSlug: 'nordeste' },
  SE: { name: 'Sergipe', slug: 'sergipe', regionSlug: 'nordeste' },
  PR: { name: 'Paraná', slug: 'parana', regionSlug: 'sul' },
  SC: { name: 'Santa Catarina', slug: 'santa-catarina', regionSlug: 'sul' },
  RS: { name: 'Rio Grande do Sul', slug: 'rio-grande-do-sul', regionSlug: 'sul' },
};

function getBrazilTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isContestOpenByDeadline(deadlineText: string, cardText: string, todayIso: string): boolean {
  const combined = `${deadlineText} ${cardText}`.toLowerCase();
  if (/\b(encerrad[oa]s?|cancelad[oa]s?|finalizad[oa]s?|suspens[oa]s?)\b/.test(combined)) {
    return false;
  }

  const dateMatches = Array.from(deadlineText.matchAll(/(\d{2})\/(\d{2})\/(\d{4})/g));
  const fallbackMatches =
    dateMatches.length > 0
      ? dateMatches
      : Array.from(cardText.matchAll(/(\d{2})\/(\d{2})\/(\d{4})/g));

  if (fallbackMatches.length > 0) {
    let maxIso = '';
    for (const m of fallbackMatches) {
      const iso = `${m[3]}-${m[2]}-${m[1]}`;
      if (iso > maxIso) maxIso = iso;
    }
    return maxIso >= todayIso;
  }

  const currentYear = Number(todayIso.slice(0, 4));
  const yearMatches = Array.from(combined.matchAll(/\b(20\d{2})\b/g)).map((m) => Number(m[1]));
  if (yearMatches.some((y) => y < currentYear)) {
    return false;
  }
  return true;
}

function cleanSpacing(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/(\d{2})\s*a(\d{2}\/\d{2}\/\d{4})/gi, '$1 a $2')
    .replace(/(até)(\d{2}\/\d{2}\/\d{4})/gi, '$1 $2')
    .trim();
}

function inferLawsAndSubjects(title: string, state: string) {
  const lower = title.toLowerCase();
  const laws = new Set<string>([
    'Constituição Federal de 1988 (Arts. 5º e 37–41)',
    'Lei nº 14.133/2021 (Nova Lei de Licitações)',
  ]);
  const subjects = new Set<string>([
    'Língua Portuguesa',
    'Direito Constitucional',
    'Direito Administrativo',
  ]);

  if (state === 'AP' || state === 'MACAPA' || lower.includes('amap') || lower.includes('macap')) {
    laws.add('Constituição do Estado do Amapá');
    laws.add('Lei Estadual AP nº 0066/1993 (RJU)');
    if (lower.includes('macap')) {
      laws.add('Lei Orgânica do Município de Macapá');
    }
    subjects.add('Legislação Estadual / Municipal (AP)');
  }

  if (lower.includes('políc') || lower.includes('polic') || lower.includes('guarda') || lower.includes('segur') || lower.includes('bombeiro')) {
    laws.add('Código Penal e Código de Processo Penal');
    laws.add('Lei de Abuso de Autoridade (13.869/2019) e Estatuto do Desarmamento');
    subjects.add('Direito Penal e Processual Penal');
    subjects.add('Legislação Extravagante');
  } else if (lower.includes('tribunal') || lower.includes('tj') || lower.includes('trt') || lower.includes('tre') || lower.includes('trf') || lower.includes('ministério público') || lower.includes('mp')) {
    laws.add('CPC / CPP e Regimento Interno do Tribunal');
    laws.add('Lei de Improbidade Administrativa (8.429/92 atualizada)');
    subjects.add('Noções de Direito Civil / Processual');
    subjects.add('Regimento Interno e Ética');
  } else if (lower.includes('sefaz') || lower.includes('fazenda') || lower.includes('tribut') || lower.includes('fiscal')) {
    laws.add('Código Tributário Nacional (CTN)');
    laws.add('Lei de Responsabilidade Fiscal (LC 101/2000)');
    subjects.add('Direito Tributário');
    subjects.add('Contabilidade Pública e Auditoria');
  } else if (lower.includes('saúde') || lower.includes('hospit') || lower.includes('enferm') || lower.includes('médic')) {
    laws.add('Leis Orgânicas do SUS (Leis 8.080/90 e 8.142/90)');
    subjects.add('Políticas de Saúde e SUS');
    subjects.add('Conhecimentos Específicos da Área');
  } else if (lower.includes('educa') || lower.includes('prof') || lower.includes('univers') || lower.includes('ifap') || lower.includes('unifap')) {
    laws.add('LDB (Lei nº 9.394/1996) e ECA (Lei nº 8.069/1990)');
    subjects.add('Legislação Educacional e Didática');
    subjects.add('Raciocínio Lógico e Informática');
  } else {
    subjects.add('Raciocínio Lógico e Matemática');
    subjects.add('Noções de Informática');
  }

  return {
    mainLaws: Array.from(laws).slice(0, 4),
    subjectsPreview: Array.from(subjects).slice(0, 5),
  };
}

async function fetchHtmlWithEncoding(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = await res.arrayBuffer();
    const utf8Text = new TextDecoder('utf-8').decode(buffer);
    if (utf8Text.includes('\uFFFD')) {
      return new TextDecoder('iso-8859-1').decode(buffer);
    }
    return utf8Text;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeTextForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function parsePciConcursosHtml(
  html: string,
  ufKey: string,
  stateName: string,
  searchQuery?: string
) {
  const $ = cheerio.load(html);
  const items: ConcursoCacheEntry['data']['concursos'] = [];
  const seen = new Set<string>();
  const todayIso = getBrazilTodayIso();
  const targetUf = ufKey === 'MACAPA' ? 'AP' : ufKey;
  const normalizedSearch = searchQuery ? normalizeTextForSearch(searchQuery) : '';

  $('div.na, div.da, div.ca').each((_, el) => {
    const anchor = $(el).find('a').first();
    const rawTitle = cleanSpacing(anchor.text());
    const href = anchor.attr('href') || '';
    if (!rawTitle || rawTitle.length < 4 || !href) return;

    const fullLink = href.startsWith('http') ? href : `https://www.pciconcursos.com.br${href}`;
    if (seen.has(fullLink)) return;

    const ccText = cleanSpacing($(el).find('.cc').text()).toUpperCase();
    if (ufKey === 'NACIONAL') {
      if (ccText && ccText !== 'NAC' && ccText !== 'BR') return;
    } else if (targetUf && targetUf !== 'TODOS') {
      if (ccText !== targetUf) return;
    }

    const cardText = cleanSpacing($(el).text());
    const cdText = cleanSpacing($(el).find('.cd').text());
    const ceText = cleanSpacing($(el).find('.ce').text());

    // Strictly keep only current / open contests whose deadline has NOT passed
    if (!isContestOpenByDeadline(ceText, cardText, todayIso)) {
      return;
    }

    const { mainLaws, subjectsPreview } = inferLawsAndSubjects(rawTitle, ufKey);

    if (normalizedSearch) {
      const searchable = normalizeTextForSearch(
        `${rawTitle} ${ccText} ${cdText} ${cardText} ${mainLaws.join(' ')} ${subjectsPreview.join(' ')}`
      );
      const terms = normalizedSearch.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => searchable.includes(t))) {
        return;
      }
    }

    seen.add(fullLink);

    const vagasMatch = cardText.match(/(\d+\s*vagas?)/i);
    const salMatch = cardText.match(/(R\$\s*[\d.,]+(?:\s*a\s*R\$\s*[\d.,]+)?)/i);
    const rangeMatch = ceText.match(/(\d{2}(?:\/\d{2}\/\d{4})?\s*a\s*\d{2}\/\d{2}\/\d{4})/i);
    const singleDateMatch = ceText.match(/(\d{2}\/\d{2}\/\d{4})/) || cardText.match(/(\d{2}\/\d{2}\/\d{4})/);
    const formattedDeadline = rangeMatch
      ? rangeMatch[1]
      : singleDateMatch
      ? `Até ${singleDateMatch[1]}`
      : ceText || 'Inscrições Abertas';

    const isNew = $(el).hasClass('na');

    items.push({
      id: `pci_${crypto.createHash('md5').update(fullLink).digest('hex').slice(0, 10)}`,
      title: rawTitle,
      organ: rawTitle.split(' - ')[0] || rawTitle,
      state: ccText || (ufKey === 'MACAPA' ? 'AP' : ufKey === 'TODOS' ? 'NACIONAL' : ufKey),
      city:
        ufKey === 'MACAPA' || /macap[áa]|unifap|ifap/i.test(rawTitle) ? 'Macapá' : undefined,
      vacancies: vagasMatch ? vagasMatch[1] : 'Várias vagas / CR',
      salary: salMatch ? salMatch[1] : 'Conforme edital',
      education: cdText || 'Nível Médio / Superior',
      deadline: formattedDeadline,
      status: isNew ? 'Novo · Inscrições Abertas' : 'Inscrições Abertas',
      link: fullLink,
      previewSummary: `${rawTitle} (${stateName}). ${cdText ? `Escolaridade e cargos: ${cdText}.` : 'Consulte o edital para distribuição de cargos e provas.'}`,
      mainLaws,
      subjectsPreview,
    });
  });

  if (ufKey === 'MACAPA' || ufKey === 'TODOS') {
    items.sort((a, b) => {
      const score = (item: typeof a) => {
        if (/macap[áa]|unifap|ifap|tjap|mpap/i.test(item.title)) return 0;
        if (item.state === 'AP' || /amap[áa]/i.test(item.title)) return 1;
        if (item.state === 'NAC' || item.state === 'NACIONAL' || item.state === 'BR') return 2;
        return 3;
      };
      return score(a) - score(b);
    });
  }

  return items.slice(0, normalizedSearch ? 40 : ufKey === 'TODOS' ? 36 : 24);
}

async function fetchConcursosWithGemini(ufKey: string, stateName: string, pciUrl: string) {
  const todayIso = getBrazilTodayIso();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Data atual de referência: ${todayIso}. Pesquise no portal PCI Concursos (${pciUrl} e https://www.pciconcursos.com.br/concursos/) APENAS os concursos públicos NOVOS e ATUALMENTE ABERTOS (com inscrições abertas a partir de ${todayIso} ou previstos com edital recente — NÃO inclua concursos encerrados ou antigos de anos anteriores) para ${stateName} (${ufKey}). Liste até 8 concursos reais e vigentes com órgão, vagas, salário aproximado, escolaridade, prazo de inscrição futuro, principais leis cobradas e matérias previstas no edital. Responda apenas em JSON válido conforme o esquema.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            organ: { type: Type.STRING },
            state: { type: Type.STRING },
            vacancies: { type: Type.STRING },
            salary: { type: Type.STRING },
            education: { type: Type.STRING },
            deadline: { type: Type.STRING },
            status: { type: Type.STRING },
            link: { type: Type.STRING },
            previewSummary: { type: Type.STRING },
            mainLaws: { type: Type.ARRAY, items: { type: Type.STRING } },
            subjectsPreview: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'organ', 'state', 'vacancies', 'salary', 'education', 'deadline', 'previewSummary', 'mainLaws', 'subjectsPreview'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim());
  return (Array.isArray(parsed) ? parsed : [])
    .filter((c: any) => isContestOpenByDeadline(String(c.deadline || ''), `${c.title || ''} ${c.status || ''}`, todayIso))
    .map((c: any, idx: number) => ({
      id: `gem_${ufKey}_${idx}_${Date.now()}`,
      title: c.title || 'Concurso Público',
      organ: c.organ || c.title || 'Órgão Público',
      state: c.state || (ufKey === 'MACAPA' ? 'AP' : ufKey),
      city: ufKey === 'MACAPA' ? 'Macapá' : undefined,
      vacancies: c.vacancies || 'A definir',
      salary: c.salary || 'Conforme edital',
      education: c.education || 'Médio / Superior',
      deadline: c.deadline || 'Inscrições Abertas',
      status: c.status || 'Inscrições Abertas',
      link: c.link && String(c.link).startsWith('http') ? c.link : pciUrl,
      previewSummary: c.previewSummary || '',
      mainLaws: Array.isArray(c.mainLaws) && c.mainLaws.length ? c.mainLaws : inferLawsAndSubjects(c.title || '', ufKey).mainLaws,
      subjectsPreview: Array.isArray(c.subjectsPreview) && c.subjectsPreview.length ? c.subjectsPreview : inferLawsAndSubjects(c.title || '', ufKey).subjectsPreview,
    }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  const server = http.createServer(app);

  // Real-time WebSocket Classroom: Sala dos Alunos do Prof. Aldo (Meet-style WebRTC)
  const wss = new WebSocketServer({ server, path: '/ws/saturday-class' });

  interface ClassroomPeer {
    ws: WebSocket;
    peerId: string;
    name: string;
    role: 'student' | 'admin';
    handRaised: boolean;
    camOn: boolean;
    micOn: boolean;
    screenOn: boolean;
  }

  const classroomPeers = new Map<string, ClassroomPeer>();
  const chatHistory: Array<{ id: string; sender: string; role: string; text: string; time: string }> = [
    {
      id: 'welcome_1',
      sender: 'Prof. Aldo Maurício',
      role: 'admin',
      text: 'Bem-vindos à Sala dos Alunos! Assim que o Prof. Aldo iniciar a aula, o vídeo e o áudio aparecem aqui ao vivo.',
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    },
  ];

  function getClassroomStatus() {
    const peers = Array.from(classroomPeers.values());
    const aldoPeer = peers.find((p) => p.role === 'admin');
    return {
      aldoOnline: Boolean(aldoPeer),
      aldoName: aldoPeer?.name || 'Prof. Dr. Aldo Maurício',
      participantCount: peers.length,
    };
  }

  function broadcastClassroom(payload: unknown, excludePeerId?: string) {
    const raw = JSON.stringify(payload);
    for (const [id, peer] of classroomPeers.entries()) {
      if (excludePeerId && id === excludePeerId) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(raw);
      }
    }
  }

  function buildParticipantList() {
    return Array.from(classroomPeers.values()).map((p) => ({
      peerId: p.peerId,
      name: p.name,
      role: p.role,
      handRaised: p.handRaised,
      camOn: p.camOn,
      micOn: p.micOn,
      screenOn: p.screenOn,
    }));
  }

  function broadcastPresence() {
    const participants = buildParticipantList();
    const status = getClassroomStatus();
    broadcastClassroom({
      type: 'presence',
      participants,
      aldoOnline: status.aldoOnline,
    });
  }

  wss.on('connection', (ws) => {
    let currentPeerId = '';

    ws.on('message', (rawMsg) => {
      try {
        const msg = JSON.parse(rawMsg.toString());
        if (msg.type === 'join') {
          currentPeerId = String(msg.peerId || crypto.randomUUID());
          const joinedPeer: ClassroomPeer = {
            ws,
            peerId: currentPeerId,
            name: String(msg.name || 'Aluno Concurseiro').slice(0, 60),
            role: msg.role === 'admin' ? 'admin' : 'student',
            handRaised: false,
            camOn: false,
            micOn: false,
            screenOn: false,
          };
          classroomPeers.set(currentPeerId, joinedPeer);
          const status = getClassroomStatus();
          ws.send(
            JSON.stringify({
              type: 'init',
              peerId: currentPeerId,
              chatHistory,
              participants: buildParticipantList(),
              aldoOnline: status.aldoOnline,
            })
          );
          broadcastClassroom(
            {
              type: 'peer:joined',
              peerId: joinedPeer.peerId,
              name: joinedPeer.name,
              role: joinedPeer.role,
            },
            currentPeerId
          );
          broadcastPresence();
        } else if (msg.type === 'chat:send' && currentPeerId) {
          const peer = classroomPeers.get(currentPeerId);
          if (!peer) return;
          const text = String(msg.text || '').trim().slice(0, 600);
          if (!text) return;
          const entry = {
            id: crypto.randomUUID(),
            sender: peer.name,
            role: peer.role,
            text,
            time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          };
          chatHistory.push(entry);
          if (chatHistory.length > 60) chatHistory.shift();
          broadcastClassroom({ type: 'chat:new', message: entry });
        } else if (msg.type === 'hand:toggle' && currentPeerId) {
          const peer = classroomPeers.get(currentPeerId);
          if (!peer) return;
          peer.handRaised = !peer.handRaised;
          broadcastPresence();
        } else if (msg.type === 'media:state' && currentPeerId) {
          const peer = classroomPeers.get(currentPeerId);
          if (!peer) return;
          if (typeof msg.camOn === 'boolean') peer.camOn = msg.camOn;
          if (typeof msg.micOn === 'boolean') peer.micOn = msg.micOn;
          if (typeof msg.screenOn === 'boolean') peer.screenOn = msg.screenOn;
          broadcastPresence();
        } else if (msg.type === 'webrtc:signal' && currentPeerId && msg.targetPeerId) {
          const sender = classroomPeers.get(currentPeerId);
          const target = classroomPeers.get(String(msg.targetPeerId));
          if (target && target.ws.readyState === WebSocket.OPEN) {
            target.ws.send(
              JSON.stringify({
                type: 'webrtc:signal',
                fromPeerId: currentPeerId,
                fromName: sender?.name || 'Participante',
                fromRole: sender?.role || 'student',
                signal: msg.signal,
              })
            );
          }
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (currentPeerId && classroomPeers.has(currentPeerId)) {
        classroomPeers.delete(currentPeerId);
        broadcastClassroom({ type: 'peer:left', peerId: currentPeerId });
        broadcastPresence();
      }
    });
  });

  // Classroom live status (tracks when Prof. Aldo is in the meeting)
  app.get('/api/classroom/status', (_req, res) => {
    res.json(getClassroomStatus());
  });

  // Healthcheck for Render & Cloud hosting
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'prof-aldo-mauricio', timestamp: new Date().toISOString() });
  });

  // Admin Authentication (Environment passcode or one-time first-run claim; Bearer token in memory)
  app.get('/api/admin/auth/status', (req, res) => {
    const { envPasscode } = getEnvAdminConfig();
    const verified = verifyAdminToken(req.headers.authorization);
    res.json({
      configured: Boolean(envPasscode || claimedAdmin),
      source: envPasscode ? 'env' : claimedAdmin ? 'claimed' : 'unclaimed',
      authenticated: Boolean(verified),
      username: verified?.username || null,
    });
  });

  app.post('/api/admin/auth/claim', (req, res) => {
    const { envPasscode } = getEnvAdminConfig();
    if (envPasscode || claimedAdmin) {
      return res.status(409).json({
        error: 'A senha de administrador já está configurada. Faça login normalmente.',
      });
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 2 || username.length > 60) {
      return res.status(400).json({ error: 'Informe um usuário válido (mínimo 2 caracteres).' });
    }
    if (password.length < 4 || password.length > 100) {
      return res.status(400).json({ error: 'A senha deve ter entre 4 e 100 caracteres.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedAdmin = {
      username: username.toLowerCase(),
      salt,
      passwordHash,
    };
    saveClaimedAdminState(RUNTIME_SESSION_SECRET, claimedAdmin);

    const { token, expiresAt } = signAdminToken(claimedAdmin.username);
    return res.json({ token, username: claimedAdmin.username, expiresAt });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      return res.status(400).json({ error: 'Informe o usuário e a senha do administrador.' });
    }

    const { envPasscode, envUsername } = getEnvAdminConfig();
    if (envPasscode) {
      const userOk = envUsername
        ? sha256Equal(username.toLowerCase(), envUsername.toLowerCase())
        : true;
      const passOk = sha256Equal(password, envPasscode);
      if (!userOk || !passOk) {
        return res.status(401).json({ error: 'Usuário ou senha de administrador incorretos.' });
      }
      const { token, expiresAt } = signAdminToken(username);
      return res.json({ token, username, expiresAt });
    }

    if (!claimedAdmin) {
      return res.status(403).json({
        error: 'Defina primeiro o usuário e a senha do administrador.',
        needsClaim: true,
      });
    }

    const userOk = sha256Equal(username.toLowerCase(), claimedAdmin.username);
    const derived = crypto.scryptSync(password, claimedAdmin.salt, 64);
    const expected = Buffer.from(claimedAdmin.passwordHash, 'hex');
    const passOk = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);

    if (!userOk || !passOk) {
      return res.status(401).json({ error: 'Usuário ou senha de administrador incorretos.' });
    }

    const { token, expiresAt } = signAdminToken(claimedAdmin.username);
    return res.json({ token, username: claimedAdmin.username, expiresAt });
  });

  // API: Live Open Concursos from PCI Concursos (excluding closed/expired contests)
  app.get('/api/concursos', async (req, res) => {
    const ufRaw = String(req.query.uf || 'MACAPA').toUpperCase();
    const forceRefresh = req.query.refresh === '1';
    const isTodos = ufRaw === 'TODOS';
    const stateMeta = isTodos
      ? { name: 'Todo Brasil (Abertos Agora)', slug: 'concursos', regionSlug: 'nacional' }
      : STATE_PCI_MAP[ufRaw] || STATE_PCI_MAP.AP;

    const pciUrl = isTodos
      ? 'https://www.pciconcursos.com.br/concursos/'
      : ufRaw === 'NACIONAL'
      ? 'https://www.pciconcursos.com.br/concursos/nacional/'
      : `https://www.pciconcursos.com.br/concursos/${stateMeta.regionSlug}/`;

    const cached = concursosCache.get(ufRaw);
    if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return res.json(cached.data);
    }

    try {
      const urlsToFetch = isTodos
        ? [
            'https://www.pciconcursos.com.br/concursos/norte/',
            'https://www.pciconcursos.com.br/concursos/',
          ]
        : ufRaw === 'NACIONAL'
        ? [
            'https://www.pciconcursos.com.br/concursos/nacional/',
            'https://www.pciconcursos.com.br/concursos/',
          ]
        : [
            `https://www.pciconcursos.com.br/concursos/${stateMeta.regionSlug}/`,
            'https://www.pciconcursos.com.br/concursos/',
          ];

      const htmlResults = await Promise.allSettled(urlsToFetch.map((u) => fetchHtmlWithEncoding(u)));
      const mergedMap = new Map<string, ConcursoCacheEntry['data']['concursos'][number]>();

      for (const r of htmlResults) {
        if (r.status === 'fulfilled') {
          const items = parsePciConcursosHtml(r.value, ufRaw, stateMeta.name);
          for (const item of items) {
            if (!mergedMap.has(item.link)) {
              mergedMap.set(item.link, item);
            }
          }
        }
      }

      const mergedList = Array.from(mergedMap.values());
      if (isTodos) {
        mergedList.sort((a, b) => {
          const score = (item: typeof a) => {
            if (/macap[áa]|unifap|ifap|tjap|mpap/i.test(item.title)) return 0;
            if (item.state === 'AP' || /amap[áa]/i.test(item.title)) return 1;
            if (item.state === 'NAC' || item.state === 'NACIONAL' || item.state === 'BR') return 2;
            return 3;
          };
          return score(a) - score(b);
        });
      }

      const merged = mergedList.slice(0, isTodos ? 36 : 24);
      if (merged.length > 0) {
        const payload: ConcursoCacheEntry['data'] = {
          uf: ufRaw,
          stateName: stateMeta.name,
          pciUrl,
          source: 'pci-live',
          concursos: merged,
        };
        concursosCache.set(ufRaw, { timestamp: Date.now(), data: payload });
        return res.json(payload);
      }
    } catch (err) {
      console.warn(`PCI direct fetch fallback for ${ufRaw}:`, (err as Error).message);
    }

    try {
      const grounded = await fetchConcursosWithGemini(ufRaw, stateMeta.name, pciUrl);
      const payload: ConcursoCacheEntry['data'] = {
        uf: ufRaw,
        stateName: stateMeta.name,
        pciUrl,
        source: 'gemini-grounding',
        concursos: grounded,
      };
      concursosCache.set(ufRaw, { timestamp: Date.now(), data: payload });
      return res.json(payload);
    } catch (err) {
      console.error('Error fetching concursos via Gemini:', err);
      return res.status(502).json({
        error: 'Não foi possível consultar os concursos abertos do PCI Concursos no momento.',
      });
    }
  });

  // API: Live Search across PCI Concursos (all regions) returning open matches inside the platform
  app.get('/api/concursos/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.status(400).json({ error: 'Digite ao menos 2 letras para pesquisar no PCI.' });
    }

    const cacheKey = `SEARCH:${normalizeTextForSearch(q)}`;
    const cached = concursosCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
      return res.json(cached.data);
    }

    const pciSearchUrl = `https://www.pciconcursos.com.br/pesquisa/?q=${encodeURIComponent(q)}`;
    const regionUrls = [
      'https://www.pciconcursos.com.br/concursos/norte/',
      'https://www.pciconcursos.com.br/concursos/nacional/',
      'https://www.pciconcursos.com.br/concursos/',
      'https://www.pciconcursos.com.br/concursos/sudeste/',
      'https://www.pciconcursos.com.br/concursos/nordeste/',
      'https://www.pciconcursos.com.br/concursos/centrooeste/',
      'https://www.pciconcursos.com.br/concursos/sul/',
    ];

    try {
      const htmlResults = await Promise.allSettled(regionUrls.map((u) => fetchHtmlWithEncoding(u)));
      const mergedMap = new Map<string, ConcursoCacheEntry['data']['concursos'][number]>();

      for (const r of htmlResults) {
        if (r.status === 'fulfilled') {
          const items = parsePciConcursosHtml(r.value, 'TODOS', `Busca PCI: ${q}`, q);
          for (const item of items) {
            if (!mergedMap.has(item.link)) {
              mergedMap.set(item.link, item);
            }
          }
        }
      }

      const directMatches = Array.from(mergedMap.values()).slice(0, 30);
      if (directMatches.length > 0) {
        const payload: ConcursoCacheEntry['data'] = {
          uf: 'TODOS',
          stateName: `Busca PCI: "${q}"`,
          pciUrl: pciSearchUrl,
          source: 'pci-live',
          concursos: directMatches,
        };
        concursosCache.set(cacheKey, { timestamp: Date.now(), data: payload });
        return res.json(payload);
      }
    } catch (err) {
      console.warn('PCI search direct fetch fallback:', (err as Error).message);
    }

    try {
      const grounded = await fetchConcursosWithGemini(
        'TODOS',
        `Busca específica no PCI Concursos para "${q}"`,
        pciSearchUrl
      );
      const payload: ConcursoCacheEntry['data'] = {
        uf: 'TODOS',
        stateName: `Busca PCI: "${q}"`,
        pciUrl: pciSearchUrl,
        source: 'gemini-grounding',
        concursos: grounded,
      };
      concursosCache.set(cacheKey, { timestamp: Date.now(), data: payload });
      return res.json(payload);
    } catch (err) {
      console.error('Error searching PCI via Gemini:', err);
      return res.status(502).json({
        error: 'Não foi possível pesquisar no PCI Concursos no momento.',
      });
    }
  });

  // API: Read & Analyze an Edital
  app.post('/api/editais/analyze', async (req, res) => {
    try {
      const { title, organ, state, link, customEditalText } = req.body || {};
      if (!title && !customEditalText) {
        return res.status(400).json({ error: 'Informe o título ou texto do edital para análise.' });
      }

      let scrapedDetail = '';
      if (link && typeof link === 'string' && link.includes('pciconcursos.com.br')) {
        try {
          const detailHtml = await fetchHtmlWithEncoding(link);
          const $ = cheerio.load(detailHtml);
          $('script, style, nav, footer').remove();
          scrapedDetail = $('article, #noticia, .conteudo, main, body')
            .first()
            .text()
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 7000);
        } catch {
          scrapedDetail = '';
        }
      }

      const prompt = `Você é o sistema pedagógico do Professor Aldo Maurício (especialista em concursos do Amapá, Macapá e todo o Brasil).
Analise este concurso/edital e produza uma prévia detalhada dos conteúdos programáticos e principais leis cobradas.

Concurso: ${title || 'Edital Personalizado'}
Órgão: ${organ || 'A confirmar'}
Estado/UF: ${state || 'BR'}
Link PCI: ${link || 'Não informado'}
Trecho extraído do portal/edital:
${scrapedDetail || customEditalText || 'Sem trecho anexado — utilize os dados oficiais do certame ou padrão da área.'}

Retorne estritamente em JSON válido no idioma Português (Brasil).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: scrapedDetail || customEditalText ? undefined : [{ googleSearch: {} }],
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              state: { type: Type.STRING },
              organ: { type: Type.STRING },
              banca: { type: Type.STRING },
              summary: { type: Type.STRING },
              mainLaws: { type: Type.ARRAY, items: { type: Type.STRING } },
              subjects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                    keyLaws: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['name', 'priority', 'topics', 'keyLaws'],
                },
              },
              aldoStudyTip: { type: Type.STRING },
              recommendedMaterialKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['title', 'state', 'organ', 'banca', 'summary', 'mainLaws', 'subjects', 'aldoStudyTip', 'recommendedMaterialKeywords'],
          },
        },
      });

      const analysis = JSON.parse((response.text ?? '{}').trim());
      return res.json(analysis);
    } catch (err) {
      console.error('Edital analysis error:', err);
      return res.status(500).json({ error: 'Falha ao analisar edital com IA.' });
    }
  });

  // API: Compare 2 or 3 Editais across States/Concursos
  app.post('/api/editais/compare', async (req, res) => {
    try {
      const { editais } = req.body || {};
      if (!Array.isArray(editais) || editais.length < 2) {
        return res.status(400).json({ error: 'Selecione pelo menos 2 editais/concursos para comparar.' });
      }

      const listText = editais
        .slice(0, 3)
        .map(
          (e: any, i: number) =>
            `[${i + 1}] ${e.title} | Estado: ${e.state} | Órgão: ${e.organ || ''} | Leis previstas: ${(e.mainLaws || []).join(', ')} | Resumo: ${e.previewSummary || ''}`
        )
        .join('\n');

      const prompt = `Compare separadamente os seguintes concursos/editais de estados distintos ou do mesmo estado, identificando:
1) Conhecimentos e leis em COMUM (onde um mesmo material/PDF atende a mais de um concurso).
2) Conhecimentos EXCLUSIVOS separados para CADA concurso e CADA edital, mostrando explicitamente o Estado e as leis específicas de cada um.
3) Plano estratégico de estudo do Prof. Aldo Maurício.

Editais selecionados:
${listText}

Responda estritamente em JSON válido em Português (Brasil).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              commonSubjects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    description: { type: Type.STRING },
                    sharedLaws: { type: Type.ARRAY, items: { type: Type.STRING } },
                    appliesTo: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['subject', 'description', 'sharedLaws', 'appliesTo'],
                },
              },
              exclusiveByConcurso: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    concursoTitle: { type: Type.STRING },
                    state: { type: Type.STRING },
                    exclusiveTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                    specificLaws: { type: Type.ARRAY, items: { type: Type.STRING } },
                    recommendedFocus: { type: Type.STRING },
                  },
                  required: ['concursoTitle', 'state', 'exclusiveTopics', 'specificLaws', 'recommendedFocus'],
                },
              },
              studyPlanRecommendation: { type: Type.STRING },
            },
            required: ['commonSubjects', 'exclusiveByConcurso', 'studyPlanRecommendation'],
          },
        },
      });

      const comparison = JSON.parse((response.text ?? '{}').trim());
      return res.json(comparison);
    } catch (err) {
      console.error('Edital compare error:', err);
      return res.status(500).json({ error: 'Falha ao comparar editais.' });
    }
  });

  // API: Admin AI Generator (Word / PDF Ready Apostila)
  app.post('/api/admin/generate-material', requireAdminBearer, async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY?.trim()) {
        return res.status(503).json({
          error: 'Chave da IA (GEMINI_API_KEY) não configurada no servidor.',
        });
      }

      const { concursoTitle, concurso, state, banca, subject, topics, includeQuestions } = req.body || {};
      const resolvedConcurso = String(concursoTitle || concurso || '').trim();
      const resolvedSubject = String(subject || '').trim() || 'Conhecimentos do Edital';
      if (!resolvedConcurso) {
        return res.status(400).json({ error: 'Informe o concurso ou edital de destino.' });
      }

      const prompt = `Você é o Professor e Mestre Aldo Maurício (referência em Macapá/AP e concursos em todo o Brasil).
Crie uma apostila completa, didática e pronta para exportação em Word e PDF para seus alunos cadastrados.

Concurso/Edital Alvo: ${resolvedConcurso}
Estado: ${String(state || '').trim() || 'AP / Nacional'}
Banca Examinadora: ${String(banca || '').trim() || 'FGV / Cebraspe / FCC'}
Disciplina: ${resolvedSubject}
Tópicos/Leis solicitadas: ${String(topics || '').trim() || 'Principais leis, súmulas e artigos mais cobrados no edital'}

Estrutura obrigatória em Markdown limpo (sem caracteres decorativos fora do padrão):
# [Título da Apostila] — Prof. Aldo Maurício
## 1. Para Qual Concurso é Indicado & Mapeamento do Edital
## 2. Legislação Principal Comentada e Esquematizada
## 3. Quadro Mnemônico & Pegadinhas de Banca
${includeQuestions !== false ? '## 4. Questões Comentadas Estilo Gran Cursos / Banca (5 questões com gabarito detalhado)' : ''}

Escreva com profundidade jurídica/pedagógica real, linguagem clara de sala de aula e artigos precisos.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const contentMarkdown = (response.text || '').trim();
      if (!contentMarkdown) {
        return res.status(502).json({
          error: 'A IA retornou uma resposta vazia. Tente ajustar a disciplina ou tópicos e gerar novamente.',
        });
      }

      return res.json({
        title: `${resolvedSubject} — ${resolvedConcurso}`.slice(0, 160),
        contentMarkdown,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('AI material generator error:', err);
      const status = Number(err?.status || err?.code || 500);
      const rawMsg = String(err?.message || '');
      if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Limite temporário de requisições da IA atingido. Aguarde alguns segundos e tente novamente.',
        });
      }
      if (status === 401 || status === 403 || rawMsg.includes('API_KEY')) {
        return res.status(503).json({
          error: 'Falha de autenticação na chave da IA (GEMINI_API_KEY). Verifique a configuração do servidor.',
        });
      }
      return res.status(500).json({
        error: `Erro ao gerar apostila com IA${rawMsg ? `: ${rawMsg.slice(0, 160)}` : '.'}`,
      });
    }
  });

  // API: Robô "Fala com Aldo"
  app.post('/api/chat-aldo', async (req, res) => {
    try {
      const { message, history, activeConcursos, materials, packages } = req.body || {};
      if (!message) {
        return res.status(400).json({ error: 'Escreva sua dúvida para o robô Fala com Aldo.' });
      }

      const concursosContext = Array.isArray(activeConcursos)
        ? activeConcursos
            .slice(0, 10)
            .map((c: any) => `- ${c.title} (${c.state}) | Leis: ${(c.mainLaws || []).join(', ')}`)
            .join('\n')
        : '';

      const materialsContext = Array.isArray(materials)
        ? materials
            .map(
              (m: any) =>
                `- [Material: ${m.title}] | Disciplina: ${m.subject} | Para: ${m.targetConcurso} (${m.targetState}) | Preço: ${m.isFree ? 'Gratuito' : `R$ ${(m.priceCents / 100).toFixed(2)}`}`
            )
            .join('\n')
        : '';

      const packagesContext = Array.isArray(packages)
        ? packages
            .map((p: any) => `- [Pacote: ${p.title}] | Concursos: ${p.targetConcursos} | R$ ${(p.priceCents / 100).toFixed(2)}`)
            .join('\n')
        : '';

      const systemInstruction = `Você é o robô "Fala com Aldo", assistente oficial da plataforma do Professor e Mestre Aldo Maurício (Macapá/AP e concursos de todo o Brasil).
Seu papel:
1. Ajudar o concurseiro a identificar QUAL PDF ou Pacote da plataforma ele deve estudar para o concurso e estado que deseja.
2. Explicar o que cai nos editais do PCI Concursos carregados na plataforma, destacando especialmente concursos de Macapá, Amapá e estados selecionados.
3. Lembrar que materiais pagos exigem pagamento via Pix do Prof. Aldo com envio de comprovante, e após aprovação o aluno baixa usando sua senha pessoal na área do aluno.
4. Convidar o aluno para as mentorias ao vivo de Sábado com o Aldo na sala de vídeo da plataforma.
Seja objetivo, acolhedor, motivador e cite exatamente os nomes dos PDFs e Pacotes listados abaixo quando recomendar estudo.

CONCURSOS ATUAIS NA PLATAFORMA:
${concursosContext || 'Concursos do Amapá, Macapá e Nacional'}

PDFs / APOSTILAS DISPONÍVEIS:
${materialsContext || 'Apostilas de Direito Penal, Legislação do Amapá, Direito Administrativo, Constitucional e Português'}

PACOTES DE PREÇO:
${packagesContext || 'Combo Amapá Essencial, Pacote Carreiras Policiais, Combo Tribunais'}`;

      const contents = [
        ...(Array.isArray(history)
          ? history.slice(-6).map((h: any) => ({
              role: h.role === 'model' ? 'model' : 'user',
              parts: [{ text: String(h.text || '') }],
            }))
          : []),
        { role: 'user', parts: [{ text: String(message) }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: { systemInstruction },
      });

      return res.json({ reply: response.text || 'Estou por aqui! Qual concurso você quer prestar?' });
    } catch (err) {
      console.error('Fala com Aldo chat error:', err);
      return res.status(500).json({ error: 'O robô Fala com Aldo está indisponível no momento.' });
    }
  });

  // API: Upload Pix Payment Receipt (stored on disk, URL saved in Firestore)
  app.post('/api/receipts/upload', (req, res) => {
    try {
      const { dataUrl, fileName } = req.body || {};
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
        return res.status(400).json({ error: 'Envie uma imagem ou PDF válido do comprovante.' });
      }
      const match = dataUrl.match(/^data:([a-zA-Z0-9/+.-]+);base64,(.+)$/);
      if (!match) {
        return res.status(400).json({ error: 'Formato de comprovante inválido.' });
      }
      const mime = match[1];
      const base64Data = match[2];
      let ext = 'png';
      if (mime.includes('jpeg') || mime.includes('jpg')) ext = 'jpg';
      else if (mime.includes('pdf')) ext = 'pdf';
      else if (mime.includes('webp')) ext = 'webp';

      const safeId = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const filePath = path.join(RECEIPTS_DIR, safeId);
      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return res.status(400).json({ error: 'Comprovante excede o limite de 5MB.' });
      }
      fs.writeFileSync(filePath, buffer);
      return res.json({
        receiptUrl: `/api/receipts/${safeId}`,
        originalName: String(fileName || safeId).slice(0, 80),
      });
    } catch (err) {
      console.error('Receipt upload error:', err);
      return res.status(500).json({ error: 'Erro ao salvar comprovante.' });
    }
  });

  app.get('/api/receipts/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      return res.status(400).send('Invalid file name');
    }
    const target = path.join(RECEIPTS_DIR, safeName);
    if (!fs.existsSync(target)) {
      return res.status(404).send('Comprovante não encontrado');
    }
    return res.sendFile(target);
  });

  // Vite / Static Middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Prof. Aldo Mauricio Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
