import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Hand,
  Lock,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  Send,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import type { PlatformConfig, UserProfile } from '../types';

interface SaturdayLiveSectionProps {
  platformConfig: PlatformConfig;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  onRequireAuth: () => void;
}

interface RoomParticipant {
  peerId: string;
  name: string;
  role: 'student' | 'admin';
  handRaised: boolean;
  camOn?: boolean;
  micOn?: boolean;
  screenOn?: boolean;
}

interface RoomChatMsg {
  id: string;
  sender: string;
  role: string;
  text: string;
  time: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const RemoteVideoView: React.FC<{
  stream: MediaStream;
  muted?: boolean;
  className?: string;
}> = ({ stream, muted = false, className = 'w-full h-full object-cover' }) => {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
  }, [stream]);

  return <video ref={ref} autoPlay playsInline muted={muted} className={className} />;
};

export const SaturdayLiveSection: React.FC<SaturdayLiveSectionProps> = ({
  platformConfig,
  userProfile,
  isAdmin,
  onRequireAuth,
}) => {
  const [joined, setJoined] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [aldoOnline, setAldoOnline] = useState(false);
  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [chatMessages, setChatMessages] = useState<RoomChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const wsRef = useRef<WebSocket | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const myPeerIdRef = useRef<string>('');
  const makingOfferRef = useRef<Map<string, boolean>>(new Map());

  // Strictly require registered userProfile liberated in the admin panel (or Prof. Aldo admin)
  const canEnterRoom = isAdmin || (Boolean(userProfile) && Boolean(userProfile?.saturdayAccess));

  const sendSignal = useCallback((targetPeerId: string, signal: unknown) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'webrtc:signal',
        targetPeerId,
        signal,
      })
    );
  }, []);

  const syncMediaState = useCallback(
    (nextCam: boolean, nextMic: boolean, nextScreen: boolean) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      wsRef.current.send(
        JSON.stringify({
          type: 'media:state',
          camOn: nextCam,
          micOn: nextMic,
          screenOn: nextScreen,
        })
      );
    },
    []
  );

  const attachLocalTracksToPeer = useCallback((pc: RTCPeerConnection) => {
    const stream = streamRef.current;
    if (!stream) return;
    for (const track of stream.getTracks()) {
      const existing = pc.getSenders().find((s) => s.track?.kind === track.kind);
      if (existing) {
        void existing.replaceTrack(track);
      } else {
        pc.addTrack(track, stream);
      }
    }
  }, []);

  const renegotiateAllPeers = useCallback(async () => {
    const stream = streamRef.current;
    if (!stream) return;
    for (const [remoteId, pc] of peersRef.current.entries()) {
      try {
        for (const track of stream.getTracks()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === track.kind);
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            pc.addTrack(track, stream);
          }
        }
        makingOfferRef.current.set(remoteId, true);
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        sendSignal(remoteId, { type: 'sdp', description: pc.localDescription });
      } catch {
        // Ignore transient renegotiation failure
      } finally {
        makingOfferRef.current.set(remoteId, false);
      }
    }
  }, [sendSignal]);

  const getOrCreatePeerConnection = useCallback(
    (remotePeerId: string) => {
      const existing = peersRef.current.get(remotePeerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      peersRef.current.set(remotePeerId, pc);

      attachLocalTracksToPeer(pc);

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(remotePeerId, { type: 'ice', candidate: event.candidate });
        }
      };

      pc.ontrack = (event) => {
        const incomingStream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : new MediaStream([event.track]);
        setRemoteStreams((prev) => ({
          ...prev,
          [remotePeerId]: incomingStream,
        }));
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === 'closed' ||
          pc.connectionState === 'failed' ||
          pc.connectionState === 'disconnected'
        ) {
          setRemoteStreams((prev) => {
            if (!prev[remotePeerId]) return prev;
            const copy = { ...prev };
            delete copy[remotePeerId];
            return copy;
          });
        }
      };

      return pc;
    },
    [attachLocalTracksToPeer, sendSignal]
  );

  const cleanupRoom = useCallback(() => {
    for (const pc of peersRef.current.values()) {
      pc.close();
    }
    peersRef.current.clear();
    makingOfferRef.current.clear();
    setRemoteStreams({});

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamOn(false);
    setMicOn(false);
    setScreenOn(false);
    setHandRaised(false);
    setJoined(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanupRoom();
    };
  }, [cleanupRoom]);

  useEffect(() => {
    if (localVideoRef.current && streamRef.current && (camOn || screenOn)) {
      localVideoRef.current.srcObject = streamRef.current;
      void localVideoRef.current.play().catch(() => {});
    }
  }, [camOn, screenOn]);

  // Poll classroom status while not yet joined so students immediately see when Prof. Aldo enters
  useEffect(() => {
    if (joined) return;
    let active = true;
    const checkStatus = () => {
      fetch('/api/classroom/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (active && d) setAldoOnline(Boolean(d.aldoOnline));
        })
        .catch(() => {});
    };
    checkStatus();
    const timer = setInterval(checkStatus, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [joined]);

  function joinClassroom() {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    if (!canEnterRoom) return;

    const myId = userProfile.uid;
    myPeerIdRef.current = myId;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/saturday-class`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'join',
          peerId: myId,
          name: isAdmin ? 'Prof. Dr. Aldo Maurício' : userProfile.name,
          role: isAdmin ? 'admin' : 'student',
        })
      );
      setJoined(true);
    };

    ws.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'init') {
          setChatMessages(data.chatHistory || []);
          setAldoOnline(Boolean(data.aldoOnline));
          const list: RoomParticipant[] = data.participants || [];
          setParticipants(list);
          for (const p of list) {
            if (p.peerId !== myId && myId < p.peerId) {
              const pc = getOrCreatePeerConnection(p.peerId);
              makingOfferRef.current.set(p.peerId, true);
              const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true,
              });
              await pc.setLocalDescription(offer);
              sendSignal(p.peerId, { type: 'sdp', description: pc.localDescription });
              makingOfferRef.current.set(p.peerId, false);
            }
          }
        } else if (data.type === 'peer:joined') {
          const remoteId = String(data.peerId || '');
          if (remoteId && remoteId !== myId && myId < remoteId) {
            const pc = getOrCreatePeerConnection(remoteId);
            makingOfferRef.current.set(remoteId, true);
            const offer = await pc.createOffer({
              offerToReceiveAudio: true,
              offerToReceiveVideo: true,
            });
            await pc.setLocalDescription(offer);
            sendSignal(remoteId, { type: 'sdp', description: pc.localDescription });
            makingOfferRef.current.set(remoteId, false);
          }
        } else if (data.type === 'peer:left') {
          const leftId = String(data.peerId || '');
          const pc = peersRef.current.get(leftId);
          if (pc) {
            pc.close();
            peersRef.current.delete(leftId);
          }
          setRemoteStreams((prev) => {
            if (!prev[leftId]) return prev;
            const copy = { ...prev };
            delete copy[leftId];
            return copy;
          });
        } else if (data.type === 'presence') {
          setParticipants(data.participants || []);
          if (typeof data.aldoOnline === 'boolean') {
            setAldoOnline(data.aldoOnline);
          }
        } else if (data.type === 'chat:new') {
          setChatMessages((prev) => [...prev, data.message]);
        } else if (data.type === 'webrtc:signal' && data.fromPeerId && data.signal) {
          const fromId = String(data.fromPeerId);
          const pc = getOrCreatePeerConnection(fromId);
          const signal = data.signal;
          const polite = myId > fromId;

          if (signal.type === 'sdp' && signal.description) {
            const desc = new RTCSessionDescription(signal.description);
            const offerCollision =
              desc.type === 'offer' &&
              (makingOfferRef.current.get(fromId) || pc.signalingState !== 'stable');

            if (offerCollision && !polite) {
              return;
            }
            await pc.setRemoteDescription(desc);
            if (desc.type === 'offer') {
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              sendSignal(fromId, { type: 'sdp', description: pc.localDescription });
            }
          } else if (signal.type === 'ice' && signal.candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } catch {
              // ignore out-of-order ICE
            }
          }
        }
      } catch {
        // ignore invalid frames
      }
    };

    ws.onclose = () => {
      cleanupRoom();
    };
  }

  async function toggleCamera() {
    setMediaError(null);
    if (camOn && streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => t.stop());
      setCamOn(false);
      setScreenOn(false);
      syncMediaState(false, micOn, false);
      return;
    }
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: micOn,
      });
      if (streamRef.current) {
        streamRef.current.getVideoTracks().forEach((t) => t.stop());
      }
      streamRef.current = camStream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = camStream;
      }
      setCamOn(true);
      setScreenOn(false);
      syncMediaState(true, micOn, false);
      await renegotiateAllPeers();
    } catch {
      setMediaError(
        'Não foi possível acessar sua câmera no navegador. Verifique a permissão ou use o chat ao vivo.'
      );
    }
  }

  async function toggleMic() {
    setMediaError(null);
    if (micOn && streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => (t.enabled = false));
      setMicOn(false);
      syncMediaState(camOn, false, screenOn);
      return;
    }
    try {
      const existingAudio = streamRef.current?.getAudioTracks() || [];
      if (existingAudio.length > 0) {
        existingAudio.forEach((t) => (t.enabled = true));
        setMicOn(true);
        syncMediaState(camOn, true, screenOn);
        return;
      }

      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const combined = new MediaStream([
        ...(streamRef.current ? streamRef.current.getVideoTracks() : []),
        ...audioStream.getAudioTracks(),
      ]);
      streamRef.current = combined;
      setMicOn(true);
      syncMediaState(camOn, true, screenOn);
      await renegotiateAllPeers();
    } catch {
      setMediaError('Microfone não autorizado no navegador.');
    }
  }

  async function shareScreen() {
    setMediaError(null);
    if (screenOn && streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => t.stop());
      setScreenOn(false);
      setCamOn(false);
      syncMediaState(false, micOn, false);
      return;
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const combined = new MediaStream([
        ...screenStream.getVideoTracks(),
        ...(streamRef.current ? streamRef.current.getAudioTracks() : []),
      ]);
      screenStream.getVideoTracks()[0].onended = () => {
        setScreenOn(false);
        syncMediaState(false, micOn, false);
      };
      streamRef.current = combined;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = combined;
      }
      setScreenOn(true);
      setCamOn(false);
      syncMediaState(false, micOn, true);
      await renegotiateAllPeers();
    } catch {
      setMediaError('Compartilhamento de tela cancelado.');
    }
  }

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!wsRef.current || !chatInput.trim()) return;
    wsRef.current.send(JSON.stringify({ type: 'chat:send', text: chatInput.trim() }));
    setChatInput('');
  }

  function toggleHand() {
    if (!wsRef.current) return;
    wsRef.current.send(JSON.stringify({ type: 'hand:toggle' }));
    setHandRaised((prev) => !prev);
  }

  const aldoParticipant = participants.find((p) => p.role === 'admin');
  const aldoRemoteStream = aldoParticipant ? remoteStreams[aldoParticipant.peerId] : undefined;
  const studentParticipants = participants.filter((p) => p.peerId !== myPeerIdRef.current);

  const waDigits = (platformConfig.pixWhatsApp || '96981419718').replace(/\D/g, '');
  const waHref = `https://wa.me/${waDigits.length <= 11 ? `55${waDigits}` : waDigits}?text=${encodeURIComponent(
    `Olá Prof. Aldo! Já me cadastrei na plataforma (${userProfile?.email || ''}) e gostaria da liberação para entrar na Sala dos Alunos.`
  )}`;

  return (
    <section id="sabado" className="py-10 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-400">
              <Radio className={`w-3.5 h-3.5 ${aldoOnline ? 'animate-pulse' : ''}`} />
              <span>
                {aldoOnline
                  ? 'PROF. ALDO AO VIVO NA SALA AGORA · Transmissão Própria Estilo Meet'
                  : 'Sala dos Alunos do Prof. Aldo · Transmissão Própria Estilo Meet'}
              </span>
            </div>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Sala de Aula ao Vivo com o Prof. Dr. Aldo Maurício
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              {platformConfig.saturdaySchedule} — Tema atual: {platformConfig.saturdayTopic}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {userProfile && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                  canEnterRoom
                    ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-700 text-amber-200'
                }`}
              >
                {canEnterRoom ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isAdmin ? 'Modo Professor (Anfitrião)' : 'Aluno Liberado no Painel'}
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Aguardando liberação no Painel
                  </>
                )}
              </span>
            )}

            {!joined ? (
              <button
                type="button"
                onClick={joinClassroom}
                disabled={Boolean(userProfile) && !canEnterRoom}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                <Video className="w-4 h-4" />
                {!userProfile
                  ? 'Entrar / Cadastrar para Ver a Aula'
                  : isAdmin
                  ? 'Iniciar Reunião como Prof. Aldo'
                  : canEnterRoom
                  ? aldoOnline
                    ? 'Entrar Agora na Aula do Prof. Aldo'
                    : 'Entrar na Sala dos Alunos'
                  : 'Aguardando Liberação do Prof. Aldo'}
              </button>
            ) : (
              <button
                type="button"
                onClick={cleanupRoom}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg whitespace-nowrap"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                Sair da Sala
              </button>
            )}
          </div>
        </div>

        {/* Locked Registered Student Notice */}
        {userProfile && !canEnterRoom && (
          <div className="mt-5 p-4 bg-slate-900 border border-amber-700/70 rounded-xl flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-200 space-y-1">
              <p className="font-semibold text-amber-300">
                Seu cadastro ({userProfile.name}) está pronto!
              </p>
              <p>
                A Sala dos Alunos é exclusiva para alunos cadastrados e liberados pelo Prof. Aldo no painel administrativo (ou com pacote com mentoria aprovado).
              </p>
            </div>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg whitespace-nowrap"
            >
              Solicitar Liberação no Zap
            </a>
          </div>
        )}

        {/* Meet-Style Classroom Stage */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-slate-950 border border-emerald-700/60 rounded-2xl overflow-hidden flex flex-col shadow-xl">
              {/* Main Spotlight Stage */}
              <div className="relative aspect-video bg-slate-950 flex items-center justify-center">
                {joined && isAdmin && (camOn || screenOn) ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : joined && !isAdmin && aldoRemoteStream ? (
                  <RemoteVideoView stream={aldoRemoteStream} />
                ) : joined && !isAdmin && (camOn || screenOn) ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="relative w-full h-full">
                    <img
                      src="/src/assets/images/macapa_study_editorial_1797111092927.jpg"
                      alt="Sala dos Alunos Prof. Aldo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-40"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent flex flex-col items-center justify-center p-6 text-center">
                      <img
                        src="/src/assets/images/aldo_professor_avatar_1797111090922.jpg"
                        alt="Prof. Aldo Maurício"
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-400 shadow-lg"
                      />
                      <h3 className="mt-3 text-lg font-semibold text-white">
                        {joined
                          ? isAdmin
                            ? 'Você entrou como Prof. Aldo — ligue sua câmera ou compartilhe a tela abaixo'
                            : aldoOnline
                            ? 'Prof. Aldo está conectado na sala!'
                            : 'Conectado na Sala — aguardando o Prof. Aldo entrar na reunião'
                          : aldoOnline
                          ? 'Prof. Aldo já entrou! Clique em "Entrar Agora" para assistir à aula'
                          : 'Sala dos Alunos do Prof. Aldo (Estilo Meet Próprio)'}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300 max-w-md">
                        {joined
                          ? 'Assim que o Prof. Aldo ativar câmera, áudio ou compartilhamento de tela, você assiste e participa aqui em tempo real.'
                          : 'Reunião ao vivo diretamente aqui na plataforma, sem precisar sair para o Google Meet. Exclusiva para alunos cadastrados e liberados no painel.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Top Overlay Live Pill */}
                <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1 bg-slate-950/85 border border-emerald-600/70 rounded-lg text-xs font-semibold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      aldoOnline || (joined && isAdmin)
                        ? 'bg-emerald-400 animate-pulse'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span className="text-white">
                    {aldoOnline || (joined && isAdmin)
                      ? 'Prof. Dr. Aldo Maurício · Ao Vivo'
                      : 'Sala dos Alunos · Aguardando Prof. Aldo'}
                  </span>
                </div>

                {/* Small Self Preview Picture-in-Picture when Student turns Camera ON while watching Aldo */}
                {joined && !isAdmin && aldoRemoteStream && (camOn || screenOn) && (
                  <div className="absolute bottom-3 right-3 w-36 aspect-video rounded-xl overflow-hidden border-2 border-emerald-400 bg-slate-900 shadow-lg">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Meet-style Bottom Control Dock */}
              <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span className="tabular-nums font-medium">
                    {participants.length} na sala
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!joined}
                    onClick={() => void toggleMic()}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-40 ${
                      micOn
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    {micOn ? 'Mic Ativo' : 'Microfone'}
                  </button>
                  <button
                    type="button"
                    disabled={!joined}
                    onClick={() => void toggleCamera()}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-40 ${
                      camOn
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                    {camOn ? 'Câmera Ligada' : 'Câmera'}
                  </button>
                  <button
                    type="button"
                    disabled={!joined}
                    onClick={() => void shareScreen()}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-40 ${
                      screenOn
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    {screenOn ? 'Parar Tela' : 'Compartilhar Tela'}
                  </button>
                  <button
                    type="button"
                    disabled={!joined}
                    onClick={toggleHand}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-40 ${
                      handRaised
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    Levantar Mão
                  </button>
                  {joined && (
                    <button
                      type="button"
                      onClick={cleanupRoom}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-red-600 hover:bg-red-500 text-white rounded-full"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      Sair
                    </button>
                  )}
                </div>
              </div>

              {mediaError && (
                <p className="px-4 py-2 text-xs text-amber-300 bg-amber-950/50 border-t border-amber-900">
                  {mediaError}
                </p>
              )}
            </div>

            {/* Meet Participant Grid */}
            {joined && studentParticipants.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {studentParticipants.map((p) => {
                  const pStream = remoteStreams[p.peerId];
                  const initials = p.name
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase() || '')
                    .join('');
                  return (
                    <div
                      key={p.peerId}
                      className={`relative aspect-video rounded-xl overflow-hidden border bg-slate-900 flex flex-col items-center justify-center ${
                        p.role === 'admin' ? 'border-emerald-400' : 'border-slate-800'
                      }`}
                    >
                      {pStream && (p.camOn || p.screenOn) ? (
                        <RemoteVideoView stream={pStream} />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center">
                          {initials || 'AL'}
                        </div>
                      )}
                      {pStream && !p.camOn && !p.screenOn && (
                        <RemoteVideoView stream={pStream} className="hidden" />
                      )}
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-slate-950/80 flex items-center justify-between gap-1 text-[10px] font-medium text-white">
                        <span className="truncate">
                          {p.name} {p.role === 'admin' ? '(Prof.)' : ''}
                        </span>
                        <span>
                          {p.handRaised ? '✋ ' : ''}
                          {p.micOn ? '🎙️' : '🔇'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Room Chat & Participants */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl flex flex-col h-[420px] lg:h-auto">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Chat da Sala dos Alunos</h3>
              <span className="text-xs text-emerald-400 font-medium">Ao vivo</span>
            </div>

            {participants.length > 0 && (
              <div className="px-4 py-2 border-b border-slate-800 text-xs text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                {participants.map((p) => (
                  <span key={p.peerId} className={p.role === 'admin' ? 'text-emerald-300 font-semibold' : ''}>
                    {p.name}
                    {p.role === 'admin' ? ' (Prof.)' : ''}
                    {p.handRaised ? ' ✋' : ''}
                  </span>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((msg) => (
                <div key={msg.id} className="text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-semibold text-emerald-400">
                      {msg.sender} {msg.role === 'admin' ? '(Professor)' : ''}
                    </span>
                    <span className="tabular-nums">{msg.time}</span>
                  </div>
                  <p className="mt-0.5 text-slate-200 leading-relaxed">{msg.text}</p>
                </div>
              ))}
              {chatMessages.length === 0 && (
                <p className="text-xs text-slate-500">
                  Entre na Sala dos Alunos para acompanhar a aula e mandar suas perguntas ao Prof. Aldo.
                </p>
              )}
            </div>

            <form
              onSubmit={sendChat}
              className="p-3 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                disabled={!joined}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={joined ? 'Enviar dúvida para o Prof. Aldo...' : 'Entre na sala para enviar...'}
                className="flex-1 px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={!joined || !chatInput.trim()}
                aria-label="Enviar mensagem no chat"
                className="p-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
