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
 * Checklist editorial da campanha base de GTA VI. Os nomes seguem a lista pública
 * de troféus/achievements consultada em dezembro de 2026; os textos foram adaptados
 * para pt-BR para uso no guia.
 */
export const TROPHIES: Trophy[] = [
  ["vice-got-a-price", "Vice Got a Price!", "Conquiste todos os outros troféus.", "platinum", "História"],
  ["just-like-paradise", "Just Like Paradise", "Conclua Gone Fishing.", "bronze", "História"],
  ["paradise-lost", "Paradise Lost", "Conclua o Capítulo 1.", "bronze", "História"],
  ["t-ass-drug-money", "T**s Ass Drug Money", "Conclua o Capítulo 2.", "bronze", "História"],
  ["vice-city-baby", "Vice City, Baby!", "Conclua o Capítulo 3.", "bronze", "História"],
  ["top-of-the-world", "Top of the World, Ma", "Conclua o Capítulo 4.", "bronze", "História"],
  ["know-when-to-get-off", "You Gotta Know When to Get Off", "Conclua a missão final.", "gold", "História", true],
  ["trust", "Trust", "Conclua Breakfast Run.", "bronze", "História"],
  ["break-the-bank", "Break the Bank", "Conclua The Cartel Heist.", "bronze", "História"],
  ["family-matters", "Family Matters", "Conclua Child's Play.", "bronze", "História"],
  ["dwnfall", "DWNFALL", "Conclua Headliners.", "bronze", "História", true],
  ["hi-jacked", "Hi-Jacked", "Conclua VCIA Takedown.", "bronze", "História", true],
  ["snow-storm", "Snow Storm", "Conclua Operation Savage Glory.", "bronze", "História", true],
  ["a-long-road", "A Long Road", "Alcance 100% de conclusão.", "gold", "História"],
  ["cunning-stunts", "Cunning Stunts", "Conclua 250 acrobacias.", "bronze", "Atividades"],
  [
    "master-of-none",
    "Master of None",
    "Experimente cada tipo de atividade pelo menos uma vez.",
    "bronze",
    "Atividades",
  ],
  [
    "the-shootist",
    "The Shootist",
    "Conquiste medalha de ouro em todos os desafios do estande de tiro.",
    "silver",
    "Atividades",
  ],
  ["top-fun", "Top Fun", "Vença uma corrida de drones Top Fun em todos os locais.", "bronze", "Atividades"],
  ["earn-cash", "Earn Cash, Not Kudos", "Vença 20 corridas diferentes.", "bronze", "Atividades"],
  ["baited-my-tackle", "Baited My Tackle", "Vença Cal em um desafio de pesca.", "bronze", "Atividades"],
  ["stick-fiddler", "Stick Fiddler", "Conclua uma partida de arcade.", "bronze", "Atividades"],
  ["road-to-rehabilitation", "Road to Rehabilitation", "Conclua a missão final de Andy.", "bronze", "Atividades"],
  ["no-boat-accident", "This Was No Boat Accident", "Conclua a missão final de Kenton.", "bronze", "Atividades"],
  ["lone-rider", "The Lone Rider", "Conclua a missão final de Billy.", "bronze", "Atividades"],
  [
    "strangers-freaks",
    "Strangers & Freaks",
    "Conclua 8 linhas de missões de estranhos pelo estado de Leonida.",
    "bronze",
    "Atividades",
  ],
  ["supply-demand", "Supply & Demand", "Conclua a missão final de Randy.", "bronze", "Atividades"],
  ["spin-on-this", "Spin On This!", "Conclua a missão final de Tyrone.", "bronze", "Atividades"],
  [
    "positive-mental-attitude",
    "Positive Mental Attitude",
    "Medite em todos os pontos de Leonida.",
    "silver",
    "Exploração",
  ],
  ["fair-game", "Fair Game", "Cace um animal único para Bret.", "bronze", "Exploração"],
  ["dont-touch-my-deck", "Don't Touch My Deck", "Conclua 3 coleções de cartas.", "bronze", "Colecionáveis"],
  ["you-wainker", "You WAiNker!", "Use o WAiNK em 100 locais.", "bronze", "Colecionáveis"],
  ["one-last-thing", "One Last Thing", "Conclua 50 desafios.", "bronze", "Atividades"],
  [
    "hot-together",
    "Hot Together",
    "Perca um nível de procurado de 4 estrelas com seu parceiro e escape.",
    "bronze",
    "Crime e combate",
  ],
  [
    "retail-therapy",
    "Retail Therapy",
    "Roube 3 lojas seguidas com seu parceiro sem perder o nível de procurado.",
    "bronze",
    "Crime e combate",
  ],
  ["whip-it-good", "Whip It Good", "Descubra 100 veículos.", "silver", "Dinheiro e veículos"],
  ["gunslinger", "Gunslinger", "Derrube 5 inimigos com um único uso do Combat Focus.", "bronze", "Crime e combate"],
  [
    "catch-me-if-you-can",
    "Catch Me If You Can",
    "Faça uma partida não programada na VCIA.",
    "bronze",
    "Crime e combate",
  ],
  ["challenging-tank", "Challenging Tank", "Kinda hot in these Rhinos.", "bronze", "Crime e combate"],
  ["sneakthief", "Sneakthief", "Roube uma joalheria sem ser detectado.", "bronze", "Crime e combate"],
  ["maximum-withdrawal", "Maximum Withdrawal", "Roube 5 cofres de banco e escape.", "silver", "Crime e combate"],
  ["classic-blitz-play", "A Classic Blitz Play", "Roube um caminhão blindado e escape.", "bronze", "Crime e combate"],
  ["goodtime-state", "The Goodtime State", "Explore toda a extensão de Leonida.", "silver", "Exploração"],
  ["pest-control", "Pest Control", "Roube uma operação ilegal de cada gangue.", "bronze", "Crime e combate"],
  ["in-the-beginning", "In The Beginning...", "Tome um coquetel com vista para Ocean Beach.", "bronze", "Exploração"],
  [
    "capital-offense",
    "Capital Offense",
    "Saia de um showroom de veículos do jeito clássico.",
    "bronze",
    "Crime e combate",
  ],
  [
    "lets-go-bowling",
    "Let's Go Bowling",
    "Faça um strike na pista de boliche Kolt & Associates.",
    "bronze",
    "Atividades",
  ],
  ["personal-best", "Personal Best", "Construa uma parceria de grande alcance.", "bronze", "História"],
  ["actions-speak", "Actions Speak Louder", "Faça escolhas — para melhor ou para pior.", "bronze", "História", true],
  ["bad-luck", "Bad Luck, I Guess", "Tente uma segunda vez.", "bronze", "História", true],
  ["truth-is-out-there", "The Truth Is Out There", "Descubra o que aconteceu.", "bronze", "Exploração", true],
  ["ten-pin", "Ten Pin", "Derrube alguém em um drive-by corpo a corpo.", "bronze", "Crime e combate"],
  [
    "dime-on-dollar",
    "Dime on the Dollar",
    "Lave US$ 250.000 em dinheiro marcado pelos seus contatos.",
    "silver",
    "Dinheiro e veículos",
  ],
  ["treat-yo-self", "Treat Yo Self", "Gaste US$ 100.000 em todas as lojas.", "bronze", "Dinheiro e veículos"],
  ["little-boxes", "Little Boxes", "Compre todas as propriedades de garagem.", "bronze", "Dinheiro e veículos"],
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
