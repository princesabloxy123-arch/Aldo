import React from 'react';

const STATE_NAMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
  BR: 'Nacional',
};

const NAME_TO_UF: Record<string, string> = {
  ACRE: 'AC',
  ALAGOAS: 'AL',
  AMAPA: 'AP',
  MACAPA: 'AP',
  AMAZONAS: 'AM',
  BAHIA: 'BA',
  CEARA: 'CE',
  'DISTRITO FEDERAL': 'DF',
  BRASILIA: 'DF',
  'ESPIRITO SANTO': 'ES',
  GOIAS: 'GO',
  MARANHAO: 'MA',
  'MATO GROSSO': 'MT',
  'MATO GROSSO DO SUL': 'MS',
  'MINAS GERAIS': 'MG',
  PARA: 'PA',
  PARAIBA: 'PB',
  PARANA: 'PR',
  PERNAMBUCO: 'PE',
  PIAUI: 'PI',
  'RIO DE JANEIRO': 'RJ',
  'RIO GRANDE DO NORTE': 'RN',
  'RIO GRANDE DO SUL': 'RS',
  RONDONIA: 'RO',
  RORAIMA: 'RR',
  'SANTA CATARINA': 'SC',
  'SAO PAULO': 'SP',
  SERGIPE: 'SE',
  TOCANTINS: 'TO',
  NACIONAL: 'BR',
  BRASIL: 'BR',
  TODOS: 'BR',
};

export function extractStateUf(rawState?: string, title?: string): string {
  const clean = (rawState || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();

  if (STATE_NAMES[clean]) return clean;
  if (NAME_TO_UF[clean]) return NAME_TO_UF[clean];

  const slashMatch = clean.match(/(?:^|[\s/-])([A-Z]{2})(?:$|[\s/-])/);
  if (slashMatch && STATE_NAMES[slashMatch[1]]) {
    return slashMatch[1];
  }

  for (const [name, uf] of Object.entries(NAME_TO_UF)) {
    if (clean.includes(name)) return uf;
  }

  if (title) {
    const normTitle = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
    if (/MACAPA|AMAPA|UNIFAP|IFAP/.test(normTitle)) return 'AP';
    const ufMatch = normTitle.match(/[-/\s(]([A-Z]{2})(?:[)\s]|$)/);
    if (ufMatch && STATE_NAMES[ufMatch[1]]) return ufMatch[1];
  }

  return clean.slice(0, 2) || 'BR';
}

export function getStateLabel(uf: string): string {
  return STATE_NAMES[uf] || uf;
}

interface StateFlagSvgProps {
  uf: string;
  className?: string;
}

const StateFlagSvg: React.FC<StateFlagSvgProps> = ({ uf, className = 'w-4 h-3' }) => {
  const renderFlagGraphic = () => {
    switch (uf) {
      case 'AP':
        // Amapá: green/yellow/blue horizontal stripes with black hoist triangle + gold border
        return (
          <>
            <rect width="24" height="5.4" y="0" fill="#009739" />
            <rect width="24" height="5.2" y="5.4" fill="#FEDD00" />
            <rect width="24" height="5.4" y="10.6" fill="#012169" />
            <polygon points="0,0 10,8 0,16" fill="#009739" stroke="#111827" strokeWidth="1" />
            <polygon points="0,2.5 7,8 0,13.5" fill="#FFFFFF" />
          </>
        );
      case 'PA':
        // Pará: red field with white diagonal stripe & blue star
        return (
          <>
            <rect width="24" height="16" fill="#D52B1E" />
            <polygon points="0,0 4.5,0 24,13 24,16 19.5,16 0,3" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="2.1" fill="#0038A8" />
          </>
        );
      case 'AM':
        // Amazonas: white/red/white horizontal with blue canton & stars
        return (
          <>
            <rect width="24" height="5.3" y="0" fill="#FFFFFF" />
            <rect width="24" height="5.4" y="5.3" fill="#D52B1E" />
            <rect width="24" height="5.3" y="10.7" fill="#FFFFFF" />
            <rect width="10" height="8" x="0" y="0" fill="#0038A8" />
            <circle cx="5" cy="4" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'SP':
        // São Paulo: black & white horizontal stripes with red canton & blue/white emblem
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <rect width="24" height="2.4" y="0" fill="#111827" />
            <rect width="24" height="2.4" y="4.6" fill="#111827" />
            <rect width="24" height="2.4" y="9.2" fill="#111827" />
            <rect width="24" height="2.4" y="13.6" fill="#111827" />
            <rect width="10" height="7" x="0" y="0" fill="#D52B1E" />
            <circle cx="5" cy="3.5" r="2" fill="#FFFFFF" />
          </>
        );
      case 'RJ':
        // Rio de Janeiro: white & sky blue quartered
        return (
          <>
            <rect width="12" height="8" x="0" y="0" fill="#FFFFFF" />
            <rect width="12" height="8" x="12" y="0" fill="#5BC2E7" />
            <rect width="12" height="8" x="0" y="8" fill="#5BC2E7" />
            <rect width="12" height="8" x="12" y="8" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="2.3" fill="#0038A8" stroke="#FBBF24" strokeWidth="0.7" />
          </>
        );
      case 'MG':
        // Minas Gerais: white with centered red triangle
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <polygon points="12,3 19,13 5,13" fill="#D52B1E" />
          </>
        );
      case 'BA':
        // Bahia: white & red stripes with blue canton & white triangle
        return (
          <>
            <rect width="24" height="4" y="0" fill="#FFFFFF" />
            <rect width="24" height="4" y="4" fill="#D52B1E" />
            <rect width="24" height="4" y="8" fill="#FFFFFF" />
            <rect width="24" height="4" y="12" fill="#D52B1E" />
            <rect width="10" height="8" x="0" y="0" fill="#0038A8" />
            <polygon points="5,1.5 8.2,6.5 1.8,6.5" fill="#FFFFFF" />
          </>
        );
      case 'DF':
        // Distrito Federal: white with green cross & yellow arrows
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <rect width="9" height="7" x="7.5" y="4.5" fill="#009739" />
            <line x1="12" y1="5.2" x2="12" y2="10.8" stroke="#FEDD00" strokeWidth="1.4" />
            <line x1="8.5" y1="8" x2="15.5" y2="8" stroke="#FEDD00" strokeWidth="1.4" />
          </>
        );
      case 'CE':
        // Ceará: green, yellow diamond, white disc
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="12,2 21,8 12,14 3,8" fill="#FEDD00" />
            <circle cx="12" cy="8" r="3" fill="#FFFFFF" />
          </>
        );
      case 'PE':
        // Pernambuco: blue over white, rainbow arc + sun + red cross
        return (
          <>
            <rect width="24" height="10.5" y="0" fill="#0038A8" />
            <rect width="24" height="5.5" y="10.5" fill="#FFFFFF" />
            <path d="M4,10.5 A8,7 0 0,1 20,10.5" fill="none" stroke="#FEDD00" strokeWidth="2.2" />
            <path d="M6,10.5 A6,5 0 0,1 18,10.5" fill="none" stroke="#D52B1E" strokeWidth="1.4" />
            <line x1="12" y1="11.5" x2="12" y2="15" stroke="#D52B1E" strokeWidth="1.4" />
            <line x1="10.3" y1="13" x2="13.7" y2="13" stroke="#D52B1E" strokeWidth="1.2" />
          </>
        );
      case 'RS':
        // Rio Grande do Sul: green / red / yellow diagonal tricolor
        return (
          <>
            <rect width="24" height="16" fill="#D52B1E" />
            <polygon points="0,0 18,0 0,13" fill="#009739" />
            <polygon points="24,16 6,16 24,3" fill="#FEDD00" />
          </>
        );
      case 'PR':
        // Paraná: green/white diagonal + blue sphere
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="0,0 8,0 24,11 24,16 16,16 0,5" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="3.2" fill="#0038A8" />
          </>
        );
      case 'SC':
        // Santa Catarina: red/white/red with green diamond
        return (
          <>
            <rect width="24" height="5.3" y="0" fill="#D52B1E" />
            <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
            <rect width="24" height="5.3" y="10.7" fill="#D52B1E" />
            <polygon points="12,3 17,8 12,13 7,8" fill="#009739" />
            <circle cx="12" cy="8" r="1.6" fill="#FEDD00" />
          </>
        );
      case 'GO':
        // Goiás: green/yellow stripes with blue canton & stars
        return (
          <>
            <rect width="24" height="16" fill="#FEDD00" />
            <rect width="24" height="2.7" y="0" fill="#009739" />
            <rect width="24" height="2.7" y="5.4" fill="#009739" />
            <rect width="24" height="2.7" y="10.8" fill="#009739" />
            <rect width="10" height="8" x="0" y="0" fill="#0038A8" />
            <circle cx="5" cy="4" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'MA':
        // Maranhão: red/white/black horizontal stripes + blue canton & white star
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <rect width="24" height="3.2" y="0" fill="#D52B1E" />
            <rect width="24" height="3.2" y="6.4" fill="#111827" />
            <rect width="24" height="3.2" y="12.8" fill="#D52B1E" />
            <rect width="9" height="8" x="0" y="0" fill="#0038A8" />
            <circle cx="4.5" cy="4" r="1.6" fill="#FFFFFF" />
          </>
        );
      case 'AC':
        // Acre: yellow & green diagonal with red star
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="0,0 24,0 0,16" fill="#FEDD00" />
            <circle cx="5" cy="4.2" r="2" fill="#D52B1E" />
          </>
        );
      case 'RR':
        // Roraima: sky blue, white diagonal, green, red bar + gold star
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="0,0 24,0 0,14" fill="#38BDF8" />
            <polygon points="0,12 20,0 24,0 24,3 4,16 0,16" fill="#FFFFFF" />
            <rect width="24" height="2" y="11" fill="#D52B1E" />
            <circle cx="12" cy="7.5" r="2" fill="#FEDD00" />
          </>
        );
      case 'RO':
        // Rondônia: blue upper, green lower triangle + white star
        return (
          <>
            <rect width="24" height="16" fill="#0038A8" />
            <polygon points="0,16 12,8 24,16" fill="#009739" />
            <polygon points="0,8 12,8 0,16" fill="#FEDD00" />
            <polygon points="24,8 12,8 24,16" fill="#FEDD00" />
            <circle cx="12" cy="6" r="2.2" fill="#FFFFFF" />
          </>
        );
      case 'TO':
        // Tocantins: blue/white/yellow diagonal + gold sun
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <polygon points="0,0 18,0 0,12" fill="#0038A8" />
            <polygon points="24,16 6,16 24,4" fill="#FEDD00" />
            <circle cx="12" cy="8" r="2.4" fill="#F59E0B" />
          </>
        );
      case 'ES':
        // Espírito Santo: sky blue / white / pink horizontal
        return (
          <>
            <rect width="24" height="5.3" y="0" fill="#38BDF8" />
            <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
            <rect width="24" height="5.3" y="10.7" fill="#EC4899" />
          </>
        );
      case 'MT':
        // Mato Grosso: blue, white diamond, green disc, gold star
        return (
          <>
            <rect width="24" height="16" fill="#0038A8" />
            <polygon points="12,1.8 21.5,8 12,14.2 2.5,8" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="3.4" fill="#009739" />
            <circle cx="12" cy="8" r="1.4" fill="#FEDD00" />
          </>
        );
      case 'MS':
        // Mato Grosso do Sul: sky blue & green split by white diagonal + gold star
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="0,0 24,0 0,16" fill="#38BDF8" />
            <polygon points="0,12 18,0 24,0 24,3 4,16 0,16" fill="#FFFFFF" />
            <circle cx="19" cy="12.5" r="1.8" fill="#FEDD00" />
          </>
        );
      case 'PI':
        // Piauí: green & yellow stripes + blue canton & white star
        return (
          <>
            <rect width="24" height="16" fill="#FEDD00" />
            <rect width="24" height="2.7" y="0" fill="#009739" />
            <rect width="24" height="2.7" y="5.4" fill="#009739" />
            <rect width="24" height="2.7" y="10.8" fill="#009739" />
            <rect width="10" height="8" x="0" y="0" fill="#0038A8" />
            <circle cx="5" cy="4" r="1.8" fill="#FFFFFF" />
          </>
        );
      case 'PB':
        // Paraíba: red & black vertical split
        return (
          <>
            <rect width="8" height="16" x="0" y="0" fill="#111827" />
            <rect width="16" height="16" x="8" y="0" fill="#D52B1E" />
            <rect width="10" height="2.4" x="11" y="6.8" fill="#FFFFFF" />
          </>
        );
      case 'RN':
        // Rio Grande do Norte: green over white with gold shield
        return (
          <>
            <rect width="24" height="8" y="0" fill="#009739" />
            <rect width="24" height="8" y="8" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="2.8" fill="#FEDD00" stroke="#0038A8" strokeWidth="0.8" />
          </>
        );
      case 'AL':
        // Alagoas: red / white / blue vertical tricolor
        return (
          <>
            <rect width="8" height="16" x="0" y="0" fill="#D52B1E" />
            <rect width="8" height="16" x="8" y="0" fill="#FFFFFF" />
            <rect width="8" height="16" x="16" y="0" fill="#0038A8" />
            <circle cx="12" cy="8" r="2" fill="#FEDD00" />
          </>
        );
      case 'SE':
        // Sergipe: green & yellow stripes with blue canton & stars
        return (
          <>
            <rect width="24" height="4" y="0" fill="#009739" />
            <rect width="24" height="4" y="4" fill="#FEDD00" />
            <rect width="24" height="4" y="8" fill="#009739" />
            <rect width="24" height="4" y="12" fill="#FEDD00" />
            <rect width="10" height="8" x="0" y="0" fill="#0038A8" />
            <circle cx="5" cy="4" r="1.5" fill="#FFFFFF" />
          </>
        );
      default:
        // Brasil (Nacional): green field, yellow diamond, blue globe with white band
        return (
          <>
            <rect width="24" height="16" fill="#009739" />
            <polygon points="12,1.8 21.5,8 12,14.2 2.5,8" fill="#FEDD00" />
            <circle cx="12" cy="8" r="3.4" fill="#012169" />
            <path d="M8.8,7.4 Q12,6.4 15.2,8.4" fill="none" stroke="#FFFFFF" strokeWidth="1" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={`${className} rounded-[2px] border border-white/30 shrink-0 shadow-xs`}
    >
      {renderFlagGraphic()}
    </svg>
  );
};

interface StateFlagBadgeProps {
  state?: string;
  title?: string;
  showFullName?: boolean;
  compact?: boolean;
}

export const StateFlagBadge: React.FC<StateFlagBadgeProps> = ({
  state,
  title,
  showFullName = false,
  compact = false,
}) => {
  const uf = extractStateUf(state, title);
  const fullName = getStateLabel(uf);

  return (
    <span
      title={`${uf} · ${fullName}`}
      className={`inline-flex items-center gap-1 rounded font-bold shrink-0 ${
        compact
          ? 'px-1 py-0.5 bg-emerald-500/20 border border-emerald-400/50 text-white text-[9px]'
          : 'px-1.5 py-0.5 bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px]'
      }`}
    >
      <StateFlagSvg uf={uf} className={compact ? 'w-3.5 h-2.5' : 'w-4 h-3'} />
      <span className="tracking-wide text-white">{uf}</span>
      {showFullName && fullName !== uf && (
        <span className="font-semibold text-emerald-300 truncate max-w-[80px]">
          · {fullName}
        </span>
      )}
    </span>
  );
};
