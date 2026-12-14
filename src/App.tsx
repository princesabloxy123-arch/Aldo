import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  ArrowRightLeft,
  Award,
  BookOpen,
  Bot,
  HelpCircle,
  MapPin,
  Megaphone,
  Phone,
  Radio,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  DEFAULT_PLATFORM_CONFIG,
  SEED_MATERIALS,
  SEED_PACKAGES,
  SEED_QUESTIONS,
} from './data/initialCatalog';
import { ConcursosSection } from './components/ConcursosSection';
import { ConcursosMarqueeTab } from './components/ConcursosMarqueeTab';
import { EditalComparatorSection } from './components/EditalComparatorSection';
import { CatalogAndPixSection } from './components/CatalogAndPixSection';
import { QuestionsGranSection } from './components/QuestionsGranSection';
import { SaturdayLiveSection } from './components/SaturdayLiveSection';
import { FalaComAldoBot } from './components/FalaComAldoBot';
import { ConcursosFloatingTicker } from './components/ConcursosFloatingTicker';
import { HeroPhotoTickerTab } from './components/HeroPhotoTickerTab';
import { HeroPhotoLeftOverlay } from './components/HeroPhotoLeftOverlay';
import {
  ClickedAnnouncementTab,
  type AnnouncementTarget,
} from './components/ClickedAnnouncementTab';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallBanner';
import { AuthStudentModal } from './components/AuthStudentModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminPanelModal, type AdminTab } from './components/AdminPanelModal';
import type {
  ConcursoItem,
  HonorCertificate,
  PaymentOrder,
  PlatformConfig,
  QuestionItem,
  StudyMaterial,
  StudyPackage,
  UserEntitlement,
  UserProfile,
} from './types';

type PlatformTab =
  | 'concursos'
  | 'rolagem'
  | 'comparador'
  | 'materiais'
  | 'questoes'
  | 'sabado'
  | 'anuncio';

const PLATFORM_TABS: Array<{ id: PlatformTab; label: string }> = [
  { id: 'concursos', label: 'Concursos PCI' },
  { id: 'rolagem', label: 'Concursos Rolantes' },
  { id: 'comparador', label: 'Comparador' },
  { id: 'materiais', label: 'Comprar PDFs & Pix' },
  { id: 'questoes', label: 'Questões' },
  { id: 'sabado', label: 'Sábado ao Vivo' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<PlatformTab>('concursos');
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementTarget | null>(null);

  // Auth & User State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Modals & Bot
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminAuthModalOpen, setAdminAuthModalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('aldo_admin_token');
    } catch {
      return null;
    }
  });
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('ai');
  const [botOpen, setBotOpen] = useState(false);
  const [botInitialPrompt, setBotInitialPrompt] = useState<string | null>(null);
  const [quickCheckoutMaterial, setQuickCheckoutMaterial] = useState<StudyMaterial | null>(null);
  const [aldoOnline, setAldoOnline] = useState(false);

  // Catalog & Platform State
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [packages, setPackages] = useState<StudyPackage[]>(SEED_PACKAGES);
  const [materials, setMaterials] = useState<StudyMaterial[]>(
    SEED_MATERIALS.map(({ contentMarkdown: _ignored, ...rest }) => rest)
  );
  const [questions, setQuestions] = useState<QuestionItem[]>(SEED_QUESTIONS);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlement[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [certificates, setCertificates] = useState<HonorCertificate[]>([]);

  // Live PCI Concursos State (Defaults to Macapá / Amapá + Auto Nationwide Ticker)
  const [selectedUf, setSelectedUf] = useState('MACAPA');
  const [concursos, setConcursos] = useState<ConcursoItem[]>([]);
  const [amapaConcursos, setAmapaConcursos] = useState<ConcursoItem[]>([]);
  const [pciAllStatesTicker, setPciAllStatesTicker] = useState<ConcursoItem[]>([]);
  const [concursosSource, setConcursosSource] = useState<'pci-live' | 'gemini-grounding' | null>(null);
  const [pciUrl, setPciUrl] = useState('https://www.pciconcursos.com.br/concursos/norte/');
  const [concursosLoading, setConcursosLoading] = useState(true);
  const [concursosError, setConcursosError] = useState<string | null>(null);
  const [pciSearchQuery, setPciSearchQuery] = useState<string | null>(null);
  const [compareList, setCompareList] = useState<ConcursoItem[]>([]);

  const loadConcursos = useCallback(async (uf: string, refresh = false) => {
    setConcursosLoading(true);
    setConcursosError(null);
    setPciSearchQuery(null);
    try {
      const res = await fetch(
        `/api/concursos?uf=${encodeURIComponent(uf)}${refresh ? '&refresh=1' : ''}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao carregar concursos.');
      setConcursos(data.concursos || []);
      if (uf === 'MACAPA') {
        setAmapaConcursos(data.concursos || []);
      }
      setConcursosSource(data.source || null);
      setPciUrl(data.pciUrl || 'https://www.pciconcursos.com.br/');
    } catch (err) {
      setConcursosError((err as Error).message);
    } finally {
      setConcursosLoading(false);
    }
  }, []);

  const searchPciConcursos = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    setConcursosLoading(true);
    setConcursosError(null);
    setPciSearchQuery(trimmed);
    try {
      const res = await fetch(`/api/concursos/search?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao pesquisar no PCI Concursos.');
      setConcursos(data.concursos || []);
      setConcursosSource(data.source || null);
      setPciUrl(data.pciUrl || 'https://www.pciconcursos.com.br/pesquisa/');
    } catch (err) {
      setConcursosError((err as Error).message);
    } finally {
      setConcursosLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConcursos(selectedUf);
  }, [selectedUf, loadConcursos]);

  useEffect(() => {
    let active = true;
    fetch('/api/concursos?uf=TODOS')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.concursos?.length) {
          setPciAllStatesTicker(data.concursos);
        }
      })
      .catch(() => {
        // Fallback smoothly to local `concursos`
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    let active = true;
    fetch('/api/admin/auth/status', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.authenticated === false) {
          setAdminToken(null);
          try {
            sessionStorage.removeItem('aldo_admin_token');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [adminToken]);

  useEffect(() => {
    let active = true;
    const poll = () => {
      fetch('/api/classroom/status')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) {
            setAldoOnline(Boolean(data.aldoOnline));
          }
        })
        .catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const ensureAdminSeedData = useCallback(async (uid: string, email: string) => {
    try {
      const configRef = doc(db, 'platformConfig', 'settings');
      const configSnap = await getDoc(configRef);
      if (!configSnap.exists()) {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email,
          createdAt: serverTimestamp(),
        });

        await setDoc(configRef, {
          ...DEFAULT_PLATFORM_CONFIG,
          updatedAt: serverTimestamp(),
        });

        for (const pkg of SEED_PACKAGES) {
          await setDoc(doc(db, 'packages', pkg.id), {
            ...pkg,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const q of SEED_QUESTIONS) {
          await setDoc(doc(db, 'questions', q.id), {
            ...q,
            createdAt: serverTimestamp(),
          });
        }
      }

      // Ensure all prepared seed PDFs/Words exist in Firestore
      for (const mat of SEED_MATERIALS) {
        const matRef = doc(db, 'materials', mat.id);
        const matSnap = await getDoc(matRef);
        if (!matSnap.exists()) {
          const { contentMarkdown, ...meta } = mat;
          await setDoc(matRef, {
            ...meta,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'materials', mat.id, 'protected', 'payload'), {
            materialId: mat.id,
            contentMarkdown,
            externalFileUrl: '',
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      console.warn('Initial admin seed check:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setIsAdmin(false);
        setOrders([]);
        setEntitlements([]);
        setStudents([]);
        setCertificates([]);
        setAuthReady(true);
        return;
      }

      let adminFlag = user.email === ADMIN_EMAIL && user.emailVerified;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (adminDoc.exists()) adminFlag = true;
        } catch {
          // ignore
        }
      }
      setIsAdmin(adminFlag);

      if (adminFlag && user.email) {
        await ensureAdminSeedData(user.uid, user.email);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [ensureAdminSeedData]);

  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'platformConfig', 'settings'),
      (snap) => {
        if (snap.exists()) {
          setPlatformConfig(snap.data() as PlatformConfig);
        }
      },
      (error) => {
        console.warn('platformConfig listener:', error.message);
      }
    );

    const pkgQuery = isAdmin
      ? query(collection(db, 'packages'), limit(50))
      : query(collection(db, 'packages'), where('active', '==', true), limit(50));

    const unsubPackages = onSnapshot(
      pkgQuery,
      (snap) => {
        if (!snap.empty) {
          setPackages(snap.docs.map((d) => d.data() as StudyPackage));
        }
      },
      (error) => {
        console.warn('packages listener:', error.message);
      }
    );

    const matQuery = isAdmin
      ? query(collection(db, 'materials'), limit(50))
      : query(collection(db, 'materials'), where('active', '==', true), limit(50));

    const unsubMaterials = onSnapshot(
      matQuery,
      (snap) => {
        if (!snap.empty) {
          setMaterials(snap.docs.map((d) => d.data() as StudyMaterial));
        }
      },
      (error) => {
        console.warn('materials listener:', error.message);
      }
    );

    const qQuery = query(collection(db, 'questions'), where('year', '>=', 2000), limit(50));
    const unsubQuestions = onSnapshot(
      qQuery,
      (snap) => {
        if (!snap.empty) {
          setQuestions(snap.docs.map((d) => d.data() as QuestionItem));
        }
      },
      (error) => {
        console.warn('questions listener:', error.message);
      }
    );

    return () => {
      unsubConfig();
      unsubPackages();
      unsubMaterials();
      unsubQuestions();
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          setUserProfile(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), limit(80))
      : query(collection(db, 'orders'), where('userId', '==', uid), limit(50));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        setOrders(snap.docs.map((d) => d.data() as PaymentOrder));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const entQuery = isAdmin
      ? query(collection(db, 'entitlements'), limit(100))
      : query(collection(db, 'entitlements'), where('userId', '==', uid), limit(50));

    const unsubEntitlements = onSnapshot(
      entQuery,
      (snap) => {
        setEntitlements(snap.docs.map((d) => d.data() as UserEntitlement));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'entitlements')
    );

    let unsubStudents: (() => void) | undefined;
    if (isAdmin) {
      const studentsQuery = query(collection(db, 'users'), limit(100));
      unsubStudents = onSnapshot(
        studentsQuery,
        (snap) => {
          setStudents(snap.docs.map((d) => d.data() as UserProfile));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
    }

    const certQuery = isAdmin
      ? query(collection(db, 'certificates'), limit(100))
      : query(collection(db, 'certificates'), where('userId', '==', uid), limit(50));

    const unsubCertificates = onSnapshot(
      certQuery,
      (snap) => {
        setCertificates(snap.docs.map((d) => d.data() as HonorCertificate));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'certificates')
    );

    return () => {
      unsubProfile();
      unsubOrders();
      unsubEntitlements();
      unsubCertificates();
      if (unsubStudents) unsubStudents();
    };
  }, [authReady, firebaseUser, isAdmin]);

  async function handleGoogleLogin() {
    await signInWithPopup(auth, googleProvider);
  }

  async function handleLogout() {
    await signOut(auth);
    setAdminToken(null);
    try {
      sessionStorage.removeItem('aldo_admin_token');
    } catch {
      // ignore
    }
    setAdminAuthModalOpen(false);
    setAuthModalOpen(false);
    setAdminModalOpen(false);
  }

  function openAdminWithGate(targetTab: AdminTab = 'ai') {
    setAdminInitialTab(targetTab);
    if (adminToken) {
      setAdminModalOpen(true);
    } else {
      setAdminAuthModalOpen(true);
    }
  }

  function handleToggleCompare(item: ConcursoItem) {
    setCompareList((prev) => {
      const exists = prev.some((c) => c.id === item.id);
      if (exists) return prev.filter((c) => c.id !== item.id);
      if (prev.length >= 3) return [...prev.slice(1), item];
      return [...prev, item];
    });
  }

  function handleAskAldoAboutConcurso(item: ConcursoItem) {
    setBotInitialPrompt(
      `Quero prestar o concurso "${item.title}" (${item.state}). Quais leis caem mais e qual PDF ou pacote do Prof. Aldo devo estudar primeiro?`
    );
    setBotOpen(true);
  }

  function openAnnouncementTab(target: AnnouncementTarget) {
    setSelectedAnnouncement(target);
    setActiveTab('anuncio');
    setTimeout(() => {
      document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    void getDocs(query(collection(db, 'users'), limit(1))).catch(() => {});
  }, [authReady, isAdmin]);

  const visibleTabs: Array<{ id: PlatformTab; label: string }> = selectedAnnouncement
    ? [...PLATFORM_TABS, { id: 'anuncio', label: 'Anúncio Selecionado' }]
    : PLATFORM_TABS;

  const tabIcon = (tabId: PlatformTab) => {
    switch (tabId) {
      case 'concursos':
        return <MapPin className="w-3.5 h-3.5" />;
      case 'rolagem':
        return <Radio className="w-3.5 h-3.5" />;
      case 'comparador':
        return <ArrowRightLeft className="w-3.5 h-3.5" />;
      case 'materiais':
        return <BookOpen className="w-3.5 h-3.5" />;
      case 'questoes':
        return <HelpCircle className="w-3.5 h-3.5" />;
      case 'sabado':
        return <Video className="w-3.5 h-3.5" />;
      case 'anuncio':
        return <Megaphone className="w-3.5 h-3.5" />;
    }
  };

  const floatingTickerConcursos = (() => {
    const merged = [...concursos, ...pciAllStatesTicker];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  })();

  const heroTickerConcursos =
    pciAllStatesTicker.length > 0 ? pciAllStatesTicker : concursos;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white">
      <OfflineIndicator />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xs border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
          <a
            href="#topo"
            className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 group"
          >
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="w-6 h-6"
              >
                <path
                  d="M18 4L4 10.5L18 17L32 10.5L18 4Z"
                  fill="#FBBF24"
                />
                <path
                  d="M9 14V20.5C9 23.2 13 25.5 18 25.5C23 25.5 27 23.2 27 20.5V14"
                  stroke="#FDE68A"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M30 11.5V19"
                  stroke="#FBBF24"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M11 29.5C13.8 28.2 16 28.2 18 29.5C20 28.2 22.2 28.2 25 29.5"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base sm:text-lg font-bold tracking-tight text-white font-['Fraunces']">
                Prof. Dr. Aldo Maurício
              </span>
              <span className="text-[10px] font-medium text-amber-300 tracking-wide">
                Leis Institucionais e Governamentais · AP
              </span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-slate-300">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'text-amber-400 underline underline-offset-8'
                    : 'hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isAdmin || adminToken) {
                  openAdminWithGate('ai');
                } else {
                  setAuthModalOpen(true);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAdmin || adminToken
                ? 'Painel Prof. Aldo'
                : firebaseUser
                ? 'Área do Aluno'
                : 'Entrar / Cadastrar'}
            </button>
          </div>
        </div>
      </header>

      <main id="topo" className="flex-1 bg-slate-950">
        <section className="pt-4 pb-4 bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            {/* PCI Concursos Rotating Notification placed between Top Bar and Prof. Aldo's Photo */}
            <HeroPhotoTickerTab
              concursos={heroTickerConcursos}
              materials={materials}
              onOpenConcursosTab={() => {
                setActiveTab('concursos');
                setTimeout(() => {
                  document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
              onOpenBuyPdfsTab={(mat) => {
                if (mat) setQuickCheckoutMaterial(mat);
                setActiveTab('materiais');
                setTimeout(() => {
                  document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
              onSelectConcurso={(item) => openAnnouncementTab({ kind: 'concurso', item })}
              onSelectMaterial={(item) => openAnnouncementTab({ kind: 'material', item })}
              onAskAldo={handleAskAldoAboutConcurso}
              searchLoading={concursosLoading}
              onSearchPci={(q) => {
                setActiveTab('concursos');
                void searchPciConcursos(q);
                setTimeout(() => {
                  document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
            />

            {/* Clean Worked Photo of Prof. Aldo Maurício with Slow Green/White Ribbon at Bottom */}
            <div className="relative w-full h-[280px] sm:h-[360px] lg:h-[420px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-lg">
              <img
                src="/src/assets/images/aldo_classroom_hero_1797111091366.jpg"
                alt="Professor Aldo Maurício em sala de aula lotada com alunos concurseiros em Macapá"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />

              {/* Transparent Left Tab Inside Photo: Amapá + Currently Open Contests */}
              <HeroPhotoLeftOverlay
                amapaConcursos={amapaConcursos}
                openConcursos={floatingTickerConcursos}
                onSelectConcurso={(item) => openAnnouncementTab({ kind: 'concurso', item })}
                onOpenAllAmapa={() => {
                  if (selectedUf === 'MACAPA' && pciSearchQuery) {
                    void loadConcursos('MACAPA');
                  } else {
                    setSelectedUf('MACAPA');
                  }
                  setActiveTab('concursos');
                  setTimeout(() => {
                    document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                  }, 80);
                }}
              />

              <div className="absolute inset-x-0 bottom-0 bg-slate-950/90 backdrop-blur-xs border-t border-emerald-500/40 py-3 overflow-hidden">
                <div className="animate-aldo-rtl items-center">
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      aria-hidden={dup === 1}
                      className="flex items-center gap-12 pr-12 whitespace-nowrap text-base sm:text-lg md:text-xl font-semibold tracking-wide"
                    >
                      <span className="text-emerald-400">
                        Prof. Dr. Aldo Maurício · Reconhecido nas Universidades do Amapá e recomendado pelas instituições
                      </span>
                      <span className="text-white">
                        Especializado na área jurídica, leis institucionais e governamentais · Concurseiros Unidos
                      </span>
                      <span className="text-emerald-300">
                        Editais PCI ao vivo · PDFs e Word liberados via Pix · WhatsApp Prof. Aldo: (96) 98141-9718
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Compact Semi-Transparent Scrolling Bar: Sala dos Alunos do Prof. Aldo (Meet Próprio) */}
            <div
              role="region"
              aria-label="Sala dos Alunos ao Vivo com o Professor Aldo"
              className="bg-emerald-950/45 backdrop-blur-md border border-emerald-400/35 rounded-xl overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between shadow-sm"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab('sabado');
                  document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 min-w-0 py-2 overflow-hidden text-left cursor-pointer"
              >
                <div className="animate-aldo-rtl items-center">
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      aria-hidden={dup === 1}
                      className="flex items-center gap-10 pr-10 whitespace-nowrap text-xs sm:text-sm font-medium"
                    >
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            aldoOnline || platformConfig.saturdayLiveActive
                              ? 'bg-emerald-400 animate-pulse'
                              : 'bg-emerald-400'
                          }`}
                        />
                        {aldoOnline
                          ? 'PROF. ALDO NA REUNIÃO AGORA · Entre na Sala dos Alunos'
                          : 'Sala dos Alunos com o Prof. Dr. Aldo Maurício · Reunião Própria na Plataforma'}
                      </span>
                      <span className="text-white/95">
                        {platformConfig.saturdayTopic}
                      </span>
                      <span className="text-emerald-200">
                        {platformConfig.saturdaySchedule} · Exclusivo para alunos cadastrados e liberados no painel
                      </span>
                    </div>
                  ))}
                </div>
              </button>

              <div className="shrink-0 flex items-center justify-end gap-2 px-3 py-1.5 bg-slate-950/45 border-t sm:border-t-0 sm:border-l border-emerald-400/25">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('sabado');
                    document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{aldoOnline ? 'Ver Aula do Aldo (Ao Vivo)' : 'Sala dos Alunos'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-emerald-300/35 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Área do Aluno</span>
                </button>
              </div>
            </div>

            {/* Segmented Tab Menus ("Abas") including Comprar PDFs & Pix */}
            <div
              role="tablist"
              aria-label="Seções da Plataforma"
              className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {visibleTabs.map((t) => {
                  const isActive = activeTab === t.id;
                  const countHint =
                    t.id === 'comparador' && compareList.length > 0
                      ? ` (${compareList.length})`
                      : '';
                  return (
                    <button
                      key={t.id}
                      role="tab"
                      aria-selected={isActive}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? t.id === 'anuncio'
                            ? 'bg-emerald-400 text-slate-950 font-semibold shadow-sm'
                            : 'bg-amber-400 text-slate-950 font-semibold shadow-sm'
                          : 'bg-slate-950 text-white border border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {tabIcon(t.id)}
                      <span>
                        {t.label}
                        {countHint}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {firebaseUser && (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {userProfile ? `Olá, ${userProfile.name.split(' ')[0]}` : 'Completar Cadastro'}
                  </button>
                )}
                {(isAdmin || adminToken) && (
                  <button
                    type="button"
                    onClick={() => openAdminWithGate('ai')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-100 bg-emerald-900/70 hover:bg-emerald-800/80 border border-emerald-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Painel Admin
                  </button>
                )}
              </div>
            </div>

            {/* Prof. Aldo Identity, Honor Certificate Block & Apostilas & Pacotes Placed Below the Menus */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4 max-w-3xl">
                <img
                  src="/src/assets/images/aldo_professor_avatar_1797111090922.jpg"
                  alt="Retrato do Professor Aldo Maurício"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-amber-400 shrink-0 shadow-md"
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold tracking-wide text-amber-300">
                    Prof. Dr. Aldo Maurício · Macapá / AP · Concurseiros Unidos
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-emerald-300 leading-snug">
                    Reconhecido nas Universidades do Amapá, recomendado pelas instituições e Doutor especializado em área jurídica, leis institucionais e governamentais.
                  </p>
                  <div className="mt-2 inline-flex flex-wrap items-center gap-2 bg-emerald-950/80 border border-emerald-700/70 rounded-lg px-3 py-1.5">
                    <Award className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-white">
                      Certificado de Honraria aos Concurseiros após a prova · Emitido para cada aluno que estudou com o Prof. Dr. Aldo Maurício.
                    </span>
                  </div>
                  <h1 className="mt-2.5 text-2xl sm:text-3xl font-semibold leading-tight text-white font-['Fraunces']">
                    Sua aprovação começa com edital lido e material direcionado
                  </h1>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Editais atualizados do PCI Concursos no Amapá e em todo o Brasil, comparação de conteúdos, PDFs e Word liberados via Pix com senha pessoal e mentoria ao vivo aos sábados.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('materiais')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  Apostilas &amp; Pacotes
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isAdmin || adminToken) {
                      openAdminWithGate('certificates');
                    } else {
                      setAuthModalOpen(true);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-emerald-100 bg-emerald-900/70 hover:bg-emerald-800/80 border border-emerald-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Award className="w-4 h-4 text-amber-400" />
                  Certificado de Honraria
                </button>
                <a
                  href={`https://wa.me/${(() => {
                    const d = (platformConfig.pixWhatsApp || '96981419718').replace(/\D/g, '');
                    return d.length <= 11 ? `55${d || '96981419718'}` : d;
                  })()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4" />
                  Zap: (96) 98141-9718
                </a>
                <button
                  type="button"
                  onClick={() => setBotOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Bot className="w-4 h-4 text-amber-400" />
                  Fala com Aldo
                </button>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </section>

        {/* Active Tab Viewport */}
        <div id="secao-ativa">
          {activeTab === 'anuncio' && selectedAnnouncement && (
            <ClickedAnnouncementTab
              target={selectedAnnouncement}
              materials={materials}
              packages={packages}
              concursos={floatingTickerConcursos}
              whatsappNumber={platformConfig.pixWhatsApp || '96981419718'}
              compareList={compareList}
              onSelectTarget={(next) => openAnnouncementTab(next)}
              onBuyMaterial={(mat) => {
                setQuickCheckoutMaterial(mat);
                setActiveTab('materiais');
              }}
              onOpenPackagesTab={() => setActiveTab('materiais')}
              onOpenConcursosTab={() => setActiveTab('concursos')}
              onToggleCompare={handleToggleCompare}
              onAskAldo={(prompt) => {
                setBotInitialPrompt(prompt);
                setBotOpen(true);
              }}
            />
          )}

          {activeTab === 'concursos' && (
            <ConcursosSection
              selectedUf={selectedUf}
              onSelectUf={setSelectedUf}
              concursos={concursos}
              source={concursosSource}
              pciUrl={pciUrl}
              loading={concursosLoading}
              error={concursosError}
              onRefresh={() =>
                pciSearchQuery
                  ? void searchPciConcursos(pciSearchQuery)
                  : void loadConcursos(selectedUf, true)
              }
              activePciSearch={pciSearchQuery}
              onSearchPci={(q) => void searchPciConcursos(q)}
              onClearPciSearch={() => void loadConcursos(selectedUf)}
              compareList={compareList}
              onToggleCompare={handleToggleCompare}
              onAskAldoAboutConcurso={handleAskAldoAboutConcurso}
              onOpenBuyPdfs={() => setActiveTab('materiais')}
              onOpenAnnouncement={(item) => openAnnouncementTab({ kind: 'concurso', item })}
            />
          )}

          {activeTab === 'rolagem' && (
            <ConcursosMarqueeTab
              selectedUf={selectedUf}
              onSelectUf={setSelectedUf}
              concursos={concursos}
              loading={concursosLoading}
              onRefresh={() =>
                pciSearchQuery
                  ? void searchPciConcursos(pciSearchQuery)
                  : void loadConcursos(selectedUf, true)
              }
              activePciSearch={pciSearchQuery}
              onSearchPci={(q) => void searchPciConcursos(q)}
              onClearPciSearch={() => void loadConcursos(selectedUf)}
              onOpenConcursosTab={() => setActiveTab('concursos')}
              onOpenBuyPdfsTab={() => setActiveTab('materiais')}
              onOpenAnnouncement={(item) => openAnnouncementTab({ kind: 'concurso', item })}
              onAskAldo={handleAskAldoAboutConcurso}
            />
          )}

          {activeTab === 'comparador' && (
            <EditalComparatorSection
              compareList={compareList}
              onRemoveFromCompare={(id) =>
                setCompareList((prev) => prev.filter((c) => c.id !== id))
              }
              onClearCompare={() => setCompareList([])}
              availableConcursos={concursos}
              onAddToCompare={handleToggleCompare}
            />
          )}

          {activeTab === 'materiais' && (
            <CatalogAndPixSection
              packages={packages}
              materials={materials}
              platformConfig={platformConfig}
              userProfile={userProfile}
              isAdmin={isAdmin}
              entitlements={entitlements}
              orders={orders}
              onRequireAuth={() => setAuthModalOpen(true)}
              quickCheckoutMaterial={quickCheckoutMaterial}
              onClearQuickCheckout={() => setQuickCheckoutMaterial(null)}
              onOpenPackageAnnouncement={(item) => openAnnouncementTab({ kind: 'package', item })}
              onOpenMaterialAnnouncement={(item) => openAnnouncementTab({ kind: 'material', item })}
            />
          )}

          {activeTab === 'questoes' && <QuestionsGranSection questions={questions} />}

          {activeTab === 'sabado' && (
            <SaturdayLiveSection
              platformConfig={platformConfig}
              userProfile={userProfile}
              isAdmin={isAdmin}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}
        </div>
      </main>

      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 py-8 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>
            © {new Date().getFullYear()} Prof. Aldo Maurício · Plataforma de Concursos (Macapá/AP &amp; Brasil)
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('concursos')}
              className="hover:text-white transition-colors"
            >
              Editais
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('materiais')}
              className="hover:text-white transition-colors"
            >
              Comprar PDFs &amp; Pix
            </button>
            <a
              href={`https://wa.me/${(() => {
                const d = (platformConfig.pixWhatsApp || '96981419718').replace(/\D/g, '');
                return d.length <= 11 ? `55${d || '96981419718'}` : d;
              })()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
            >
              WhatsApp: (96) 98141-9718
            </a>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hover:text-white transition-colors"
            >
              Área do Aluno
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Rotating Concurso Notifications Widget */}
      <ConcursosFloatingTicker
        concursos={floatingTickerConcursos}
        materials={materials}
        onOpenConcursosTab={() => setActiveTab('concursos')}
        onOpenBuyPdfsTab={(mat) => {
          if (mat) setQuickCheckoutMaterial(mat);
          setActiveTab('materiais');
        }}
        onSelectConcurso={(item) => openAnnouncementTab({ kind: 'concurso', item })}
        onSelectMaterial={(item) => openAnnouncementTab({ kind: 'material', item })}
        onAskAldo={handleAskAldoAboutConcurso}
      />

      {/* Floating Robot: Fala com Aldo */}
      <FalaComAldoBot
        open={botOpen}
        onToggle={setBotOpen}
        initialPrompt={botInitialPrompt}
        onClearInitialPrompt={() => setBotInitialPrompt(null)}
        activeConcursos={concursos}
        materials={materials}
        packages={packages}
        whatsappNumber={platformConfig.pixWhatsApp || '96981419718'}
      />

      {/* Student Registration / Account Modal */}
      <AuthStudentModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        firebaseUser={firebaseUser}
        userProfile={userProfile}
        isAdmin={isAdmin}
        aldoOnline={aldoOnline}
        orders={orders.filter((o) => !firebaseUser || o.userId === firebaseUser.uid)}
        entitlements={entitlements.filter((e) => !firebaseUser || e.userId === firebaseUser.uid)}
        packages={packages}
        materials={materials}
        certificates={certificates.filter((c) => !firebaseUser || c.userId === firebaseUser.uid)}
        onGoogleLogin={handleGoogleLogin}
        onLogout={handleLogout}
        onOpenAdminPanel={() => openAdminWithGate('ai')}
        onOpenAdminLogin={() => setAdminAuthModalOpen(true)}
        onOpenDownloads={() => {
          setAuthModalOpen(false);
          setActiveTab('materiais');
          setTimeout(() => {
            document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }}
        onEnterClassroom={() => {
          setAuthModalOpen(false);
          setActiveTab('sabado');
          setTimeout(() => {
            document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }}
      />

      {/* Admin Username + Password Auth Modal */}
      <AdminAuthModal
        open={adminAuthModalOpen}
        onClose={() => setAdminAuthModalOpen(false)}
        onAuthenticated={(token) => {
          setAdminToken(token);
          try {
            sessionStorage.setItem('aldo_admin_token', token);
          } catch {
            // ignore
          }
          setAdminAuthModalOpen(false);
          setAdminModalOpen(true);
        }}
      />

      {/* Prof. Aldo Admin Panel */}
      {((isAdmin && firebaseUser) || adminToken) && adminToken && (
        <AdminPanelModal
          open={adminModalOpen}
          onClose={() => setAdminModalOpen(false)}
          adminUid={firebaseUser?.uid || 'admin_session'}
          adminToken={adminToken}
          isFirebaseAdmin={Boolean(isAdmin && firebaseUser)}
          platformConfig={platformConfig}
          packages={packages}
          materials={materials}
          orders={orders}
          students={students}
          entitlements={entitlements}
          certificates={certificates}
          concursos={floatingTickerConcursos}
          initialTab={adminInitialTab}
          onConnectGoogleAdmin={handleGoogleLogin}
          onRequireAdminReauth={() => {
            setAdminToken(null);
            try {
              sessionStorage.removeItem('aldo_admin_token');
            } catch {
              // ignore
            }
            setAdminModalOpen(false);
            setAdminAuthModalOpen(true);
          }}
          onEnterClassroom={() => {
            setAdminModalOpen(false);
            setActiveTab('sabado');
            setTimeout(() => {
              document.getElementById('secao-ativa')?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
          }}
        />
      )}
    </div>
  );
}
