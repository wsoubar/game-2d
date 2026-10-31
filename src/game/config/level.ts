import type { EnemyKind } from '../types';
export const ARENA_WIDTH = 1060;
export const STREET_TOP = 386;
export const STREET_BOTTOM = 550;
export interface WaveConfig { name: string; enemies: EnemyKind[] }
export interface LevelConfig {
  id: string;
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
  { id: 'district', name: 'A última rua', subtitle: 'Distrito 07 · 00:12', accent: '#d7f76b', tint: 0x151a27, signs: ['MIDNIGHT', 'NIGHT LINE', 'LAST STOP'], waves: WAVES },
  { id: 'docks', name: 'Maré de aço', subtitle: 'Docas · 02:35', accent: '#69c9df', tint: 0x10262f, signs: ['PIER 09', 'CARGO BAY', 'LOW TIDE'], waves: [
    { name: 'CAIS ABANDONADO', enemies: ['runner', 'brawler', 'runner'] },
    { name: 'PÁTIO DE CARGA', enemies: ['bruiser', 'runner', 'brawler', 'runner'] },
    { name: 'MARÉ DE AÇO', enemies: ['runner', 'bruiser', 'bruiser', 'runner'] },
  ] },
  { id: 'foundry', name: 'Coração de ferro', subtitle: 'Fundição · 04:48', accent: '#f4bd67', tint: 0x2b1e25, signs: ['FOUNDRY', 'FURNACE 03', 'IRON HEART'], waves: [
    { name: 'PORTÃO DA FUNDIÇÃO', enemies: ['bruiser', 'runner', 'brawler', 'runner'] },
    { name: 'LINHA DE FOGO', enemies: ['bruiser', 'bruiser', 'runner', 'brawler'] },
    { name: 'O REGENTE · CONFRONTO FINAL', enemies: ['warden'] },
  ] },
];
