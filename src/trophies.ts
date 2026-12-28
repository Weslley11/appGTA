export type TrophyLevel = "platinum" | "gold" | "silver" | "bronze";

export type Trophy = {
  id: string;
  name: string;
  description: string;
  level: TrophyLevel;
  category: "História" | "Atividades" | "Crime e combate" | "Exploração" | "Colecionáveis" | "Dinheiro e veículos";
  hidden?: boolean;
};

/**
 * The 55 base-game trophies. Tiers and hidden flags were checked in December 2026 against the lists of GTABase,
 * GTA Playbook and TimeSaver, which agree (1 platinum, 2 gold, 6 silver, 46 bronze; 28 hidden). The requirements
 * are in our own words; how to earn each one is in guide/tips.ts. Ids are saved on people's phones: never change them.
 */
export const TROPHIES: Trophy[] = [
  ["vice-got-a-price", "Vice Got a Price!", "Conquiste todos os outros troféus.", "platinum", "História"],
  ["just-like-paradise", "Just Like Paradise", "Conclua Gone Fishing (Capítulo 1).", "bronze", "História", true],
  ["paradise-lost", "Paradise Lost", "Conclua o Capítulo 1.", "bronze", "História", true],
  ["t-ass-drug-money", "T**s Ass Drug Money", "Conclua o Capítulo 2.", "bronze", "História", true],
  ["vice-city-baby", "Vice City, Baby!", "Conclua o Capítulo 3.", "bronze", "História", true],
  ["top-of-the-world", "Top Of The World, Ma", "Conclua o Capítulo 4.", "bronze", "História", true],
  ["know-when-to-get-off", "You Gotta Know When to Get Off", "Conclua a missão final.", "gold", "História", true],
  ["trust", "Trust", "Conclua Breakfast Run (Capítulo 2).", "bronze", "História", true],
  ["break-the-bank", "Break the Bank", "Conclua The Cartel Heist (Capítulo 3).", "bronze", "História", true],
  ["family-matters", "Family Matters", "Conclua Child's Play (Capítulo 4).", "bronze", "História", true],
  ["dwnfall", "DWNFALL", "Conclua Headliners (Capítulo 4).", "bronze", "História", true],
  ["hi-jacked", "Hi-Jacked", "Conclua VCIA Takedown (Capítulo 4).", "bronze", "História", true],
  ["snow-storm", "Snow Storm", "Conclua Operation Savage Glory (Capítulo 5).", "bronze", "História", true],
  ["a-long-road", "A Long Road", "Alcance 100% de conclusão.", "gold", "História"],
  ["cunning-stunts", "Cunning Stunts", "Conclua 250 das 397 acrobacias.", "silver", "Atividades"],
  ["master-of-none", "Master of None", "Experimente cada um dos 9 tipos de atividade.", "bronze", "Atividades"],
  ["the-shootist", "The Shootist", "Ouro nos 42 desafios dos estandes de tiro.", "silver", "Atividades"],
  ["top-fun", "Top Fun", "Vença uma corrida de drone em cada um dos 14 locais.", "bronze", "Atividades"],
  ["earn-cash", "Earn Cash, Not Kudos", "Vença 20 corridas diferentes.", "bronze", "Atividades"],
  ["baited-my-tackle", "Baited My Tackle", "Vença Cal em um desafio de pesca.", "bronze", "Atividades"],
  ["stick-fiddler", "Stick Fiddler", "Conclua uma partida de fliperama.", "bronze", "Atividades"],
  ["road-to-rehabilitation", "Road to Rehabilitation", "Conclua a missão final de Andy.", "bronze", "Atividades", true],
  ["no-boat-accident", "This Was No Boat Accident", "Conclua a missão final de Kenton.", "bronze", "Atividades", true],
  ["lone-rider", "The Lone Rider", "Conclua a missão final de Billy.", "bronze", "Atividades", true],
  ["strangers-freaks", "Strangers & Freaks", "Conclua 8 linhas de missões de estranhos.", "silver", "Atividades"],
  ["supply-demand", "Supply & Demand", "Conclua a missão final de Randy.", "bronze", "Atividades", true],
  ["spin-on-this", "Spin On This!", "Conclua a missão final de Tyrone.", "bronze", "Atividades", true],
  [
    "positive-mental-attitude",
    "Positive Mental Attitude",
    "Medite em todos os pontos de Leonida.",
    "bronze",
    "Exploração",
  ],
  ["fair-game", "Fair Game", "Cace um animal único para Bret.", "bronze", "Exploração", true],
  ["dont-touch-my-deck", "Don't Touch My Deck", "Complete 3 coleções de cartas.", "silver", "Colecionáveis"],
  ["you-wainker", "You WAiNKer!", "Escaneie 100 locais com o WAiNK.", "silver", "Colecionáveis"],
  ["one-last-thing", "One Last Thing", "Conclua 50 dos 80 desafios.", "bronze", "Atividades"],
  ["hot-together", "Hot Together", "Escape de 4 estrelas de procurado com o parceiro.", "bronze", "Crime e combate"],
  [
    "retail-therapy",
    "Retail Therapy",
    "Roube 3 lojas seguidas com o parceiro sem perder o nível de procurado.",
    "bronze",
    "Crime e combate",
  ],
  ["whip-it-good", "Whip It Good", "Descubra 100 veículos com o WAiNK.", "bronze", "Dinheiro e veículos"],
  ["gunslinger", "Gunslinger", "Derrube 5 inimigos em um único Combat Focus.", "bronze", "Crime e combate"],
  [
    "catch-me-if-you-can",
    "Catch Me If You Can",
    "Decole com um avião de passageiros parado no aeroporto VCIA.",
    "bronze",
    "Crime e combate",
    true,
  ],
  [
    "challenging-tank",
    "Challenging Tank",
    "Roube um tanque Rhino e derrube inimigos com ele.",
    "bronze",
    "Crime e combate",
    true,
  ],
  ["sneakthief", "Sneakthief", "Roube uma joalheria sem ser detectado.", "bronze", "Crime e combate"],
  ["maximum-withdrawal", "Maximum Withdrawal", "Roube 5 cofres-fortes de banco e escape.", "silver", "Crime e combate"],
  ["classic-blitz-play", "A Classic Blitz Play", "Roube um carro-forte e escape.", "bronze", "Crime e combate"],
  ["goodtime-state", "The Goodtime State", "Revele o mapa inteiro de Leonida.", "bronze", "Exploração"],
  ["pest-control", "Pest Control", "Roube uma operação ilegal de cada uma das 9 gangues.", "bronze", "Crime e combate"],
  [
    "in-the-beginning",
    "In The Beginning…",
    "Tome um drinque no bar da cobertura do Ocean View.",
    "bronze",
    "Exploração",
    true,
  ],
  [
    "capital-offense",
    "Capital Offense",
    "Saia da concessionária com o Banshee azul pela vitrine.",
    "bronze",
    "Crime e combate",
    true,
  ],
  [
    "lets-go-bowling",
    "Let's Go Bowling",
    "Leve os 3 itens de valor do Kingpin Bowling e despiste a polícia.",
    "bronze",
    "Crime e combate",
    true,
  ],
  ["personal-best", "Personal Best", "Chegue à Força máxima com Jason e com Lucia.", "bronze", "Atividades", true],
  ["actions-speak", "Actions Speak Louder", "Faça 500 ações que mexem no Perfil Criminal.", "bronze", "História", true],
  [
    "bad-luck",
    "Bad Luck, I Guess",
    "Roube de novo o Payday Loans de Little Cuba, só com Lucia.",
    "bronze",
    "Crime e combate",
    true,
  ],
  [
    "truth-is-out-there",
    "The Truth Is Out There",
    "Encontre o OVNI no Condado de Kelly.",
    "bronze",
    "Exploração",
    true,
  ],
  ["ten-pin", "Ten Pin", "Chute 10 pedestres em 60 segundos em cima de uma moto.", "bronze", "Crime e combate", true],
  ["dime-on-dollar", "Dime on the Dollar", "Lave US$ 250.000 em notas marcadas.", "bronze", "Dinheiro e veículos"],
  ["treat-yo-self", "Treat Yo Self", "Gaste US$ 100.000 em lojas.", "bronze", "Dinheiro e veículos"],
  ["little-boxes", "Little Boxes", "Compre as 8 garagens à venda.", "bronze", "Dinheiro e veículos"],
  ["on-the-spot", "On the Spot", "Registre 10 veículos no aplicativo Scooter Bros.", "bronze", "Dinheiro e veículos"],
].map(([id, name, description, level, category, hidden]): Trophy => ({
  id: id as string,
  name: name as string,
  description: description as string,
  level: level as TrophyLevel,
  category: category as Trophy["category"],
  ...(hidden ? { hidden: true } : {}),
}));

export const LEVEL_LABELS: Record<TrophyLevel, string> = {
  platinum: "Platina",
  gold: "Ouro",
  silver: "Prata",
  bronze: "Bronze",
};
