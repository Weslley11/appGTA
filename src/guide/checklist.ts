export type CheckGroup = "História e crimes" | "Exploração" | "Atividades" | "Descobertas";

export type Check = {
  id: string;
  name: string;
  need: number;
  total?: number;
  /** Dollar targets are shown as money. */
  money?: boolean;
  /** What the line is worth in the game's 100% (GTABites and GTABase give the same numbers). */
  weight: number;
  group: CheckGroup;
  tip: string;
  /** Location types whose "found" marks on our map count toward this line. */
  mapTypes?: string[];
  route?: string;
};

const H: CheckGroup = "História e crimes";
const E: CheckGroup = "Exploração";
const A: CheckGroup = "Atividades";
const D: CheckGroup = "Descobertas";

/** The 35 lines of the game's 100% checklist (trophy A Long Road). */
// prettier-ignore
export const CHECKS: Check[] = [
  { id: "historia", name: "História completa", need: 1, weight: 50, group: H, tip: "Vá até os créditos. A lista dos 100% aparece no menu Progresso depois deles." },
  { id: "opcionais", name: "Tarefas opcionais", need: 100, weight: 6, group: H, tip: "Missões opcionais, estranhos, entregas do Moses e do Randy, meditações. Aceite quando aparecerem e passa de 100 sem esforço." },
  { id: "gangues", name: "Operações de gangue", need: 39, total: 39, weight: 3, group: H, tip: "Leve todos os itens de valor na primeira visita. O que ficar demora a reaparecer.", mapTypes: ["Gang operation", "Gang Operation"], route: "gangues" },
  { id: "bancos", name: "Bancos", need: 22, total: 22, weight: 2, group: H, tip: "Abrem depois de Credit Check (Cap. 3). Nos pequenos, pegue a gaveta e o cofre.", mapTypes: ["Bank"], route: "bancos" },
  { id: "payday", name: "Payday Loans", need: 7, total: 7, weight: 2, group: H, tip: "Primeiro o caixa, depois o cofre dos fundos. Faça o de Little Cuba só com Lucia e ganhe Bad Luck, I Guess.", mapTypes: ["Payday loan"], route: "payday" },
  { id: "smash", name: "Smash 'N' Grabs", need: 34, total: 35, weight: 2, group: H, tip: "Lojas de penhor (Cap. 2) e joalherias (Cap. 3). Só conta com o cofre dos fundos.", mapTypes: ["Smash 'n' Grab"], route: "smash" },
  { id: "lojas", name: "Assaltos a lojas", need: 50, total: 91, weight: 2, group: H, tip: "Lojas diferentes. Bom para fazer no caminho das outras rotas.", mapTypes: ["Convenience store", "Liquor store"], route: "lojas" },
  { id: "cofres", name: "Cofres-fortes", need: 8, total: 8, weight: 2, group: H, tip: "Abrem com That's Where the Money Is (Cap. 4). Leve uma moto rápida: são 4 estrelas ou mais." },
  { id: "narcoticos", name: "Narcóticos vendidos", need: 100000, money: true, weight: 2, group: H, tip: "Vem das operações de gangue e dos flamingos." },
  { id: "joias", name: "Joias vendidas", need: 100000, money: true, weight: 2, group: H, tip: "Fazer todas as joalherias já cobre." },
  { id: "notas", name: "Notas marcadas lavadas", need: 250000, money: true, weight: 2, group: H, tip: "Precisa do Dye Pack Jammer, de Credit Check. Também dá Dime on the Dollar." },
  { id: "veiculos", name: "Veículos vendidos", need: 200000, money: true, weight: 2, group: H, tip: "A Wish List do Randy paga muito mais do que vender carro comum." },

  { id: "kenton", name: "Conjuntos do Kenton", need: 5, total: 7, weight: 1, group: E, tip: "Pense em fazer os 7: as descobertas submarinas também pedem os naufrágios.", route: "naufragios" },
  { id: "cartas", name: "Coleções de cartas", need: 15, total: 18, weight: 1, group: E, tip: "Só coleção completa conta. Deixe de fora as três mais trabalhosas." },
  { id: "waink", name: "Locais WAiNK", need: 100, weight: 1, group: E, tip: "Pontos turísticos, curiosidades e esculturas.", mapTypes: ["WAiNK curiosity", "WAiNK landmark", "WAiNK sculpture"], route: "waink" },
  { id: "submarinas", name: "Descobertas submarinas", need: 33, total: 33, weight: 1, group: E, tip: "É uma das poucas linhas que exige tudo. Nosso mapa ainda não tem as 33.", mapTypes: ["Underwater discovery"], route: "submarinas" },
  { id: "revistas", name: "Revistas, livros e HQs", need: 30, total: 34, weight: 1, group: E, tip: "Só edições diferentes. As trocas de livros contam aqui." },
  { id: "meditacao", name: "Meditações", need: 15, total: 18, weight: 1, group: E, tip: "O mesmo ponto vale com Jason e com Lucia. Para o troféu, faça todas.", route: "meditacao" },
  { id: "flamingos", name: "Flamingos de cocaína", need: 100, total: 125, weight: 1, group: E, tip: "Atire nos cor-de-rosa de bico preto e branco. Os de bico amarelo são enfeite. O jogo não marca os que você já quebrou, então marque aqui.", mapTypes: ["Cocaine Flamingo"], route: "flamingos" },
  { id: "playlists", name: "Playlists exclusivas", need: 2, total: 2, weight: 1, group: E, tip: "Escaneie os cartazes: The Sniper of La Perle e The Vault Radio. Os dois têm pontos no mapa." },
  { id: "estilos", name: "Estilos descobertos", need: 70, total: 79, weight: 1, group: E, tip: "Tatuagens de revistas e relógios de luxo. Muitos relógios vêm das operações de gangue." },

  { id: "corridas", name: "Corridas diferentes", need: 30, total: 40, weight: 1, group: A, tip: "Só a vitória em corridas diferentes conta." },
  { id: "medalhas", name: "Ouro em desafios de corrida", need: 10, total: 13, weight: 1, group: A, tip: "Escolha as 10 mais fáceis." },
  { id: "tiro", name: "Ouro nos estandes de tiro", need: 42, total: 42, weight: 1, group: A, tip: "24 no Rodgers Ranch e 18 no Griffin. Também dá The Shootist." },
  { id: "videogames", name: "Videogames", need: 4, total: 4, weight: 1, group: A, tip: "Basta começar cada um. Três na TV de casa e Bang For Your Buck no fliperama." },
  { id: "sinuca", name: "Adversários de sinuca", need: 5, total: 7, weight: 1, group: A, tip: "Vença quaisquer 5 nos bares." },
  { id: "minigolfe", name: "Minigolfe", need: 2, total: 3, weight: 1, group: A, tip: "Campo de golfe comum não conta." },
  { id: "cestas", name: "Cestas de basquete", need: 90, total: 100, weight: 1, group: A, tip: "Uma cesta feita em cada quadra. Repetir a mesma não conta.", mapTypes: ["Basketball hoop"], route: "cestas" },
  { id: "drones", name: "Provas de drone", need: 42, total: 42, weight: 1, group: A, tip: "14 locais com 3 provas. Bata o tempo nas duas primeiras para abrir a terceira.", mapTypes: ["Drone race"], route: "drones" },
  { id: "acrobacias", name: "Acrobacias", need: 300, total: 397, weight: 1, group: A, tip: "202 pontes, 130 saltos, 40 voos de faca e 25 BASE jumps. Dá para pular os voos de faca.", mapTypes: ["Under the bridge", "Stunt jump", "Knife flight", "BASE jump"], route: "pontes" },
  { id: "desafios", name: "Desafios", need: 70, total: 80, weight: 1, group: A, tip: "Deixe por último e pule os 10 mais chatos." },
  { id: "bret", name: "Baralhos de alvos do Bret", need: 15, total: 15, weight: 1, group: A, tip: "Só com Jason. Tiro limpo na cabeça ou no coração mantém o animal intacto." },

  { id: "modelos", name: "Modelos de veículos", need: 200, total: 277, weight: 1, group: D, tip: "Escaneie com o WAiNK desde o começo. Barcos e aeronaves contam; os Standout não." },
  { id: "armas", name: "Armas comuns", need: 50, total: 66, weight: 1, group: D, tip: "Segurar uma vez basta, até a de um inimigo. Armas únicas não contam." },
  { id: "animais", name: "Animais estudados", need: 100, total: 255, weight: 1, group: D, tip: "Só com binóculos. Não precisa caçar." },
];

/** The best of what was typed in and what is marked on the map, capped at the line's target. */
export const progressOf = (c: Check, typed: number, onMap: number) => Math.min(c.need, Math.max(typed, onMap));

/** The share of the game's 100% covered by finished lines. The game may also credit partial lines; we don't guess. */
export const closedPercent = (value: (c: Check) => number) =>
  CHECKS.reduce((sum, c) => sum + (value(c) >= c.need ? c.weight : 0), 0);
