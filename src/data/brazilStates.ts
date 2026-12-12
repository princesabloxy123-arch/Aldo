export interface BrazilStateInfo {
  uf: string;
  name: string;
  region: 'Norte' | 'Nordeste' | 'Centro-Oeste' | 'Sudeste' | 'Sul' | 'Nacional';
  pciSlug: string;
}

export const BRAZIL_STATES: BrazilStateInfo[] = [
  { uf: 'MACAPA', name: 'Macapá (AP)', region: 'Norte', pciSlug: 'macapa-ap' },
  { uf: 'AP', name: 'Amapá', region: 'Norte', pciSlug: 'amapa' },
  { uf: 'NACIONAL', name: 'Nacional / Federais', region: 'Nacional', pciSlug: 'nacional' },
  { uf: 'TODOS', name: 'Todo Brasil (Abertos)', region: 'Nacional', pciSlug: 'concursos' },
  { uf: 'PA', name: 'Pará', region: 'Norte', pciSlug: 'para' },
  { uf: 'AM', name: 'Amazonas', region: 'Norte', pciSlug: 'amazonas' },
  { uf: 'RR', name: 'Roraima', region: 'Norte', pciSlug: 'roraima' },
  { uf: 'AC', name: 'Acre', region: 'Norte', pciSlug: 'acre' },
  { uf: 'RO', name: 'Rondônia', region: 'Norte', pciSlug: 'rondonia' },
  { uf: 'TO', name: 'Tocantins', region: 'Norte', pciSlug: 'tocantins' },
  { uf: 'DF', name: 'Distrito Federal', region: 'Centro-Oeste', pciSlug: 'distrito-federal' },
  { uf: 'GO', name: 'Goiás', region: 'Centro-Oeste', pciSlug: 'goias' },
  { uf: 'MT', name: 'Mato Grosso', region: 'Centro-Oeste', pciSlug: 'mato-grosso' },
  { uf: 'MS', name: 'Mato Grosso do Sul', region: 'Centro-Oeste', pciSlug: 'mato-grosso-do-sul' },
  { uf: 'SP', name: 'São Paulo', region: 'Sudeste', pciSlug: 'sao-paulo' },
  { uf: 'RJ', name: 'Rio de Janeiro', region: 'Sudeste', pciSlug: 'rio-de-janeiro' },
  { uf: 'MG', name: 'Minas Gerais', region: 'Sudeste', pciSlug: 'minas-gerais' },
  { uf: 'ES', name: 'Espírito Santo', region: 'Sudeste', pciSlug: 'espirito-santo' },
  { uf: 'BA', name: 'Bahia', region: 'Nordeste', pciSlug: 'bahia' },
  { uf: 'CE', name: 'Ceará', region: 'Nordeste', pciSlug: 'ceara' },
  { uf: 'PE', name: 'Pernambuco', region: 'Nordeste', pciSlug: 'pernambuco' },
  { uf: 'MA', name: 'Maranhão', region: 'Nordeste', pciSlug: 'maranhao' },
  { uf: 'PI', name: 'Piauí', region: 'Nordeste', pciSlug: 'piaui' },
  { uf: 'RN', name: 'Rio Grande do Norte', region: 'Nordeste', pciSlug: 'rio-grande-do-norte' },
  { uf: 'PB', name: 'Paraíba', region: 'Nordeste', pciSlug: 'paraiba' },
  { uf: 'AL', name: 'Alagoas', region: 'Nordeste', pciSlug: 'alagoas' },
  { uf: 'SE', name: 'Sergipe', region: 'Nordeste', pciSlug: 'sergipe' },
  { uf: 'PR', name: 'Paraná', region: 'Sul', pciSlug: 'parana' },
  { uf: 'SC', name: 'Santa Catarina', region: 'Sul', pciSlug: 'santa-catarina' },
  { uf: 'RS', name: 'Rio Grande do Sul', region: 'Sul', pciSlug: 'rio-grande-do-sul' },
];
