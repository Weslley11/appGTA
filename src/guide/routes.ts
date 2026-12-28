export type Spot = {
  id: string;
  name: string;
  /** The name in Portuguese, once the app has loaded the translations. */
  label?: string;
  kind: string;
  type?: string;
  x: number;
  y: number;
  district?: string;
};
export type Stop = { ids: string[]; name: string; x: number; y: number; district?: string };

export type RouteDef = {
  id: string;
  name: string;
  vehicle: string;
  tip: string;
  /** Which locations it visits: by type, or by hand in a fixed order. */
  types?: string[];
  ids?: string[];
  /** Always last, whatever the order (it only opens after the others). */
  last?: string;
  /** Several locations at one spot are a single stop. */
  grouped?: boolean;
};

export const ROUTES: RouteDef[] = [
  {
    id: "meditacao",
    name: "Meditações",
    vehicle: "Helicóptero ou avião",
    tip: "Chame o parceiro e medite com os dois antes de sair de cada ponto. O topo do Monte Kalaga fica por último porque só aparece depois dos outros.",
    ids: [1, 3, 4, 5, 6, 7, 8, 9].map((n) => `meditation-00${n}`),
    last: "meditation-010",
  },
  {
    id: "naufragios",
    name: "Naufrágios do Kenton",
    vehicle: "Barco com equipamento de mergulho",
    tip: "A ordem é a de liberação: os dois primeiros no Capítulo 1, três depois de voltar à loja do Kenton e os dois últimos depois de Maritime Dispute. Leve o detector de metais e procure baús enterrados perto do casco.",
    ids: [2, 1, 5, 4, 6, 3, 7].map((n) => `shipwreck-00${n}`),
  },
  {
    id: "pontes",
    name: "Sob as pontes",
    vehicle: "Lapwing Mallard, o avião de menor envergadura",
    tip: "Passe voando, sem encostar na água nem na ponte. Sobre ruas é mais fácil entre 22h e 5h, com menos trânsito. O Mallard fica em Wild Hog Point; se não estiver, salve e carregue.",
    types: ["Under the bridge"],
  },
  {
    id: "saltos",
    name: "Saltos de carro",
    vehicle: "Moto ou carro rápido",
    tip: "Basta completar o salto. O desafio extra de cada um é opcional.",
    types: ["Stunt jump"],
  },
  {
    id: "flamingos",
    name: "Flamingos de cocaína",
    vehicle: "Carro ou moto",
    tip: "Só os de bico preto e branco contam, e você precisa de 100. O mapa tem alguns pontos a mais que os 125 do jogo, então pode haver repetidos.",
    types: ["Cocaine Flamingo"],
  },
  {
    id: "drones",
    name: "Provas de drone",
    vehicle: "Carro ou helicóptero",
    tip: "Cada parada tem 3 provas. Faça as três de uma vez.",
    types: ["Drone race"],
    grouped: true,
  },
  {
    id: "waink",
    name: "Locais WAiNK",
    vehicle: "Carro, terminando a pé",
    tip: "Você precisa de 100. Pule os que ficarem longe demais.",
    types: ["WAiNK curiosity", "WAiNK landmark", "WAiNK sculpture"],
  },
  {
    id: "submarinas",
    name: "Descobertas submarinas",
    vehicle: "Barco com equipamento de mergulho",
    tip: "Junte com os naufrágios do Kenton. Aqui é preciso fazer todas.",
    types: ["Underwater discovery"],
  },
  {
    id: "cestas",
    name: "Cestas de basquete",
    vehicle: "Carro",
    tip: "Uma cesta por quadra. Você precisa de 90.",
    types: ["Basketball hoop"],
  },
  {
    id: "gangues",
    name: "Operações de gangue",
    vehicle: "Carro com porta-malas",
    tip: "Limpe tudo na primeira visita e venda os narcóticos no caminho.",
    types: ["Gang operation", "Gang Operation"],
  },
  {
    id: "portal",
    name: "Portal de 2002",
    vehicle: "Carro, sempre dirigindo você mesmo",
    tip: "A ordem é obrigatória. Viagem rápida e direção automática quebram a sequência. O botão de cada subestação está na descrição do ponto. O reator, no fim, só entre 19h e 6h.",
    ids: Array.from({ length: 14 }, (_, i) => `vice-city-portal-0${String(i + 1).padStart(2, "0")}`),
  },
  {
    id: "laboratorios",
    name: "Laboratórios do Tyrone",
    vehicle: "Carro",
    tip: "Só com Jason, a partir do Capítulo 3. Procure a van de lavanderia na porta.",
    types: ["Kitty Litter Lab"],
  },
  {
    id: "bancos",
    name: "Bancos",
    vehicle: "Moto rápida",
    tip: "Depois de Credit Check. Despiste a polícia antes do próximo.",
    types: ["Bank"],
  },
  {
    id: "payday",
    name: "Payday Loans",
    vehicle: "Carro",
    tip: "No de Little Cuba, vá só com Lucia e fuja a pé: vale Bad Luck, I Guess.",
    types: ["Payday loan"],
  },
  {
    id: "smash",
    name: "Joalherias e penhores",
    vehicle: "Moto rápida",
    tip: "Sempre abra o cofre dos fundos, senão a loja não conta.",
    types: ["Smash 'n' Grab"],
  },
  {
    id: "lojas",
    name: "Assaltos a lojas",
    vehicle: "Moto",
    tip: "Você precisa de 50 lojas diferentes.",
    types: ["Convenience store", "Liquor store"],
  },
];

/** Where people usually set off from, in map units. */
export const STARTS = [
  { id: "vice", name: "Vice City", x: 500, y: 490 },
  { id: "lento", name: "Key Lento", x: 441, y: 677 },
  { id: "gellhorn", name: "Port Gellhorn", x: 311, y: 409 },
];

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** With `grouped`, locations within SAME of each other are one stop: a drone site's three trials share a spot. */
const SAME = 0.6;
export function toStops(spots: Spot[], grouped = false): Stop[] {
  const stops: Stop[] = [];
  for (const s of spots) {
    const at = grouped ? stops.find((t) => dist(t, s) < SAME) : undefined;
    if (at) at.ids.push(s.id);
    else stops.push({ ids: [s.id], name: s.label ?? s.name, x: s.x, y: s.y, district: s.district });
  }
  return stops;
}

/**
 * A short path through every stop from `start`: nearest neighbour, then 2-opt until no swap helps.
 * Distances are straight lines, so roads and water can make another order better in places.
 */
export function orderStops(stops: Stop[], start: { x: number; y: number }): Stop[] {
  const left = [...stops];
  const path: Stop[] = [];
  let at = start;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (dist(at, left[i]) < dist(at, left[best])) best = i;
    const [next] = left.splice(best, 1);
    path.push(next);
    at = next;
  }
  for (let improved = true; improved;) {
    improved = false;
    for (let i = 0; i < path.length - 1; i++)
      for (let j = i + 1; j < path.length; j++) {
        const before = i ? path[i - 1] : start;
        const after = path[j + 1] as Stop | undefined;
        const now = dist(before, path[i]) + (after ? dist(path[j], after) : 0);
        const swapped = dist(before, path[j]) + (after ? dist(path[i], after) : 0);
        if (swapped < now - 1e-9) {
          path.splice(i, j - i + 1, ...path.slice(i, j + 1).reverse());
          improved = true;
        }
      }
  }
  return path;
}

export function buildRoute(def: RouteDef, items: Spot[], start: { x: number; y: number }): Stop[] {
  const byId = new Map(items.map((it) => [it.id, it]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((it): it is Spot => !!it);
  // A fixed list keeps its order when the game unlocks it that way; only `last` lists are free to reorder.
  if (def.ids && !def.last) return toStops(pick(def.ids));
  const spots = def.ids ? pick(def.ids) : items.filter((it) => it.type !== undefined && def.types!.includes(it.type));
  return [...orderStops(toStops(spots, def.grouped), start), ...toStops(pick(def.last ? [def.last] : []))];
}

/** Straight-line length in km. One map unit is 32 game units (../geo.ts), taken as metres. */
export const lengthKm = (stops: { x: number; y: number }[]) =>
  stops.slice(1).reduce((sum, s, i) => sum + dist(stops[i], s), 0) * 0.032;
