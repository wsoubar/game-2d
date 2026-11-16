import type { EnemyKind } from '../types';
export const ARENA_WIDTH = 1060;
export const STREET_TOP = 386;
export const STREET_BOTTOM = 550;
export interface WaveConfig { name: string; enemies: EnemyKind[] }
export interface LevelConfig {
  id: string;
  theme: 'street' | 'docks' | 'foundry' | 'market' | 'subway' | 'power' | 'rooftops' | 'canal' | 'rail' | 'citadel';
  name: string;
  subtitle: string;
  accent: string;
  tint: number;
  signs: [string, string, string];
  waves: WaveConfig[];
}
// Preserve the original slice as the opening chapter of the campaign.
export const WAVES: WaveConfig[] = [
  { name: 'BECOS DO DISTRITO', enemies: ['brawler', 'brawler', 'bruiser'] },
  { name: 'LINHA NOTURNA', enemies: ['brawler', 'bruiser', 'brawler', 'brawler'] },
  { name: 'A ÚLTIMA RUA', enemies: ['bruiser', 'brawler', 'bruiser', 'brawler'] },
];
export const LEVELS: LevelConfig[] = [
  { id: 'district', theme: 'street', name: 'A última rua', subtitle: 'Distrito 07 · 00:12', accent: '#d7f76b', tint: 0x151a27, signs: ['MIDNIGHT', 'NIGHT LINE', 'LAST STOP'], waves: WAVES },
  { id: 'docks', theme: 'docks', name: 'Maré de aço', subtitle: 'Docas · 02:35', accent: '#69c9df', tint: 0x10262f, signs: ['PIER 09', 'CARGO BAY', 'LOW TIDE'], waves: [
    { name: 'CAIS ABANDONADO', enemies: ['runner', 'brawler', 'runner'] },
    { name: 'PÁTIO DE CARGA', enemies: ['bruiser', 'runner', 'brawler', 'runner'] },
    { name: 'MARÉ DE AÇO', enemies: ['runner', 'bruiser', 'bruiser', 'runner'] },
  ] },
  { id: 'foundry', theme: 'foundry', name: 'Coração de ferro', subtitle: 'Fundição · 04:48', accent: '#f4bd67', tint: 0x2b1e25, signs: ['FOUNDRY', 'FURNACE 03', 'IRON HEART'], waves: [
    { name: 'PORTÃO DA FUNDIÇÃO', enemies: ['bruiser', 'runner', 'brawler', 'runner'] },
    { name: 'LINHA DE FOGO', enemies: ['bruiser', 'bruiser', 'runner', 'brawler'] },
    { name: 'O REGENTE · PRIMEIRO CONFRONTO', enemies: ['warden'] },
  ] },
  { id: 'market', theme: 'market', name: 'Mercado das sombras', subtitle: 'Mercado · 05:20', accent: '#ed8caf', tint: 0x291b31, signs: ['NIGHT MARKET', 'AFTER HOURS', 'SHADOW WALK'], waves: [
    { name: 'FEIRA FECHADA', enemies: ['runner', 'brawler', 'bruiser', 'brawler'] },
    { name: 'CORREDOR DAS BARRACAS', enemies: ['runner', 'runner', 'bruiser', 'brawler'] },
    { name: 'MERCADO DAS SOMBRAS', enemies: ['bruiser', 'runner', 'brawler', 'bruiser'] },
  ] },
  { id: 'subway', theme: 'subway', name: 'Último trem', subtitle: 'Metrô · 05:46', accent: '#83b6f4', tint: 0x182337, signs: ['LINE 05', 'PLATFORM B', 'LAST TRAIN'], waves: [
    { name: 'ACESSO AO METRÔ', enemies: ['brawler', 'runner', 'runner', 'bruiser'] },
    { name: 'PLATAFORMA VAZIA', enemies: ['bruiser', 'brawler', 'bruiser', 'runner'] },
    { name: 'ÚLTIMO TREM', enemies: ['runner', 'bruiser', 'runner', 'bruiser', 'brawler'] },
  ] },
  { id: 'power', theme: 'power', name: 'Alta tensão', subtitle: 'Subestação · 06:05', accent: '#d1a1fa', tint: 0x241f35, signs: ['POWER GRID', 'SECTOR 06', 'LIVE WIRE'], waves: [
    { name: 'GRADE DE SEGURANÇA', enemies: ['bruiser', 'brawler', 'runner', 'bruiser'] },
    { name: 'TRANSFORMADORES', enemies: ['runner', 'bruiser', 'brawler', 'runner', 'brawler'] },
    { name: 'ALTA TENSÃO', enemies: ['bruiser', 'runner', 'bruiser', 'runner', 'brawler'] },
  ] },
  { id: 'rooftops', theme: 'rooftops', name: 'Acima do distrito', subtitle: 'Coberturas · 06:22', accent: '#a5d4e8', tint: 0x263249, signs: ['SKY WALK', 'ROOF 07', 'HIGH GROUND'], waves: [
    { name: 'ESCADA DE SERVIÇO', enemies: ['runner', 'runner', 'brawler', 'bruiser'] },
    { name: 'PASSARELA SUSPENSA', enemies: ['bruiser', 'runner', 'runner', 'bruiser', 'brawler'] },
    { name: 'ACIMA DO DISTRITO', enemies: ['runner', 'bruiser', 'brawler', 'bruiser', 'runner'] },
  ] },
  { id: 'canal', theme: 'canal', name: 'Águas escuras', subtitle: 'Canal · 06:41', accent: '#72d2c2', tint: 0x173434, signs: ['CANAL 08', 'FLOOD GATE', 'DARK WATER'], waves: [
    { name: 'MARGEM DO CANAL', enemies: ['brawler', 'bruiser', 'runner', 'runner', 'brawler'] },
    { name: 'COMPORTAS', enemies: ['bruiser', 'runner', 'bruiser', 'runner'] },
    { name: 'ÁGUAS ESCURAS', enemies: ['bruiser', 'brawler', 'runner', 'bruiser', 'runner'] },
  ] },
  { id: 'rail', theme: 'rail', name: 'Linha de ruptura', subtitle: 'Pátio ferroviário · 07:03', accent: '#f1a074', tint: 0x34272a, signs: ['RAIL YARD', 'TRACK 09', 'BREAK POINT'], waves: [
    { name: 'PÁTIO FERROVIÁRIO', enemies: ['bruiser', 'runner', 'brawler', 'bruiser', 'runner'] },
    { name: 'VAGÕES PARADOS', enemies: ['runner', 'bruiser', 'runner', 'bruiser', 'brawler'] },
    { name: 'LINHA DE RUPTURA', enemies: ['bruiser', 'bruiser', 'runner', 'brawler', 'runner'] },
  ] },
  { id: 'citadel', theme: 'citadel', name: 'O amanhecer do distrito', subtitle: 'Fortaleza · 07:25', accent: '#f5d28b', tint: 0x353044, signs: ['CITADEL', 'INNER GATE', 'NEW DAWN'], waves: [
    { name: 'MURALHA EXTERNA', enemies: ['bruiser', 'runner', 'bruiser', 'runner', 'brawler'] },
    { name: 'GUARDA DO REGENTE', enemies: ['bruiser', 'bruiser', 'runner', 'brawler', 'runner'] },
    { name: 'O REGENTE · CONFRONTO FINAL', enemies: ['warden'] },
  ] },
];

export const stageNumber = (index: number) => String(index + 1).padStart(2, '0');
