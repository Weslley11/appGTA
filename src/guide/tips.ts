import type { Pin, Trust } from "./types";

export type Tip = { how: string; trust: Trust; pins?: Pin[]; route?: string };

const story = "Sai sozinho com a história. Não dá para perder.";

/** How to earn each trophy, by trophy id (../trophies.ts). */
export const TIPS: Record<string, Tip> = {
  "vice-got-a-price": {
    how: "É o último a sair. O gargalo é A Long Road: quase todos os outros caem no caminho dos 100%.",
    trust: "ok",
  },
  "just-like-paradise": { how: story, trust: "ok" },
  "paradise-lost": { how: `${story} Aparece depois da primeira missão do Capítulo 2.`, trust: "ok" },
  "t-ass-drug-money": { how: `${story} Aparece quando o Capítulo 3 começa.`, trust: "ok" },
  "vice-city-baby": { how: `${story} Aparece depois das primeiras missões do Capítulo 4.`, trust: "ok" },
  "top-of-the-world": { how: story, trust: "ok" },
  "know-when-to-get-off": {
    how: "Vale com qualquer final. Faça um save manual separado antes, porque não existe repetição de missão.",
    trust: "ok",
  },
  trust: { how: story, trust: "ok" },
  "break-the-bank": { how: story, trust: "ok" },
  "family-matters": { how: story, trust: "ok" },
  dwnfall: { how: story, trust: "ok" },
  "hi-jacked": { how: story, trust: "ok" },
  "snow-storm": { how: story, trust: "ok" },
  "a-long-road": {
    how: "Feche as 35 linhas da aba 100% do Guia. A maioria não exige tudo: são 100 de 125 flamingos e 15 de 18 coleções de cartas, por exemplo.",
    trust: "ok",
  },
  "cunning-stunts": {
    how: "Voar sob pontes é o jeito mais rápido: são 202, e cada uma conta na primeira passagem. Some os saltos de carro de Vice City e passa de 250. Siga até 300, que é o que os 100% pedem.",
    trust: "ok",
    route: "pontes",
  },
  "master-of-none": {
    how: "Faça cada tipo de atividade uma vez. O menu Progresso, em Atividades, mostra qual falta.",
    trust: "ok",
  },
  "the-shootist": {
    how: "São 24 ouros no Rodgers Ranch e 18 no Griffin. Pague o termo de US$ 5 no balcão antes. Faça um lugar inteiro por vez.",
    trust: "ok",
    pins: [
      { id: "shooting-range-004", label: "Rodgers Ranch" },
      { id: "shooting-range-014", label: "Griffin" },
    ],
  },
  "top-fun": {
    how: "Para o troféu basta vencer uma vez por local. Se já está lá, faça as 3 provas: os 100% pedem as 42, e a terceira só abre quando você bate o tempo nas duas primeiras.",
    trust: "ok",
    route: "drones",
  },
  "earn-cash": {
    how: "Repetir a mesma corrida não conta. Vá até 30, que é o número dos 100%.",
    trust: "ok",
  },
  "baited-my-tackle": { how: "Cal manda mensagem depois de Feng Shui, no Capítulo 1. Aceite e vença.", trust: "ok" },
  "stick-fiddler": {
    how: "Uma partida completa em qualquer fliperama resolve. Aproveite e jogue Bang For Your Buck, que só existe nas máquinas e conta para os 100%.",
    trust: "ok",
  },
  "road-to-rehabilitation": {
    how: "Cinco missões só com Lucia, a partir do Capítulo 3. A última é Puff Puff Pass.",
    trust: "ok",
  },
  "no-boat-accident": {
    how: "Limpe os primeiros naufrágios, volte à loja do Kenton e siga até Maritime Dispute, no Capítulo 3. Alguns guias dizem que são precisos os 7 locais; os mais detalhados dizem que não.",
    trust: "split",
    route: "naufragios",
    pins: [{ id: "fence-014", label: "Kenton" }],
  },
  "lone-rider": { how: "Cinco serviços a partir do Capítulo 2. O último é Hometown Heroes.", trust: "ok" },
  "strangers-freaks": {
    how: "Contam Dr. Merle, Freddie, Kirk, Kyle, Alvan, Yago, Papa Audacity, Pilot Pete e, segundo parte dos guias, Dodos Rising. Andy, Billy, Kenton, Randy e Tyrone têm troféu próprio e não contam. Faça todas para não depender da conta. O passo a passo está em Segredos.",
    trust: "split",
  },
  "supply-demand": {
    how: "Entregue os carros da Wish List do Randy (Capítulo 3) e siga até Delivery Day, no Capítulo 4. Também é o jeito mais rápido de chegar aos US$ 200 mil em veículos dos 100%.",
    trust: "ok",
  },
  "spin-on-this": {
    how: "Só com Jason. Destrua os laboratórios de Kitty Litter e faça o serviço final do Tyrone. Os laboratórios já achados estão no mapa.",
    trust: "ok",
    route: "laboratorios",
  },
  "positive-mental-attitude": {
    how: "São 8 pontos que valem uma vez com Jason e outra com Lucia. Depois deles aparece o último, no topo do Monte Kalaga. A meditação na varanda do Capítulo 1 não é obrigatória: se perder, surge uma substituta no Capítulo 2.",
    trust: "ok",
    route: "meditacao",
  },
  "fair-game": {
    how: "Só com Jason, depois de Coffee Break (Capítulo 2). Mate o animal com um tiro limpo na cabeça ou no coração e avise o Bret.",
    trust: "ok",
    pins: [{ id: "hunting-013", label: "Crocodilo único" }],
  },
  "dont-touch-my-deck": {
    how: "Comece por Backyard Wrestling (12 cartas) e Delights Dancers (18), as menores. Vender não tira a carta da coleção. Termine uma coleção antes de espalhar esforço.",
    trust: "ok",
  },
  "you-wainker": {
    how: "O mapa tem mais de 100 pontos marcados. Vá a pé quando o celular avisar e escaneie no caminho das outras rotas.",
    trust: "ok",
    route: "waink",
  },
  "one-last-thing": {
    how: "Muitos saem jogando. Olhe a lista só depois da história e continue até 70, que é o número dos 100%.",
    trust: "ok",
  },
  "hot-together": {
    how: "Jogue com o parceiro junto. Um cofre-forte de banco sempre dá 4 estrelas ou mais, então dá para juntar com Maximum Withdrawal.",
    trust: "ok",
  },
  "retail-therapy": {
    how: "Leve o parceiro e escolha lojas próximas. No norte de Vice City há joalherias quase lado a lado: saia de uma e vá direto para a outra sem despistar a polícia.",
    trust: "ok",
    pins: [
      { id: "smash-n-grab-010", label: "Icegem" },
      { id: "smash-n-grab-011", label: "Richardson" },
      { id: "smash-n-grab-012", label: "All That Glitters" },
    ],
  },
  "whip-it-good": {
    how: "Pare numa avenida movimentada e escaneie o que passar. Continue até 200 modelos para os 100%.",
    trust: "ok",
  },
  gunslinger: {
    how: "Entre num esconderijo de gangue, espere o grupo se juntar e só então ative o Focus.",
    trust: "ok",
  },
  "catch-me-if-you-can": {
    how: "Entre no aeroporto e pegue um avião parado no portão. E3 e E4 são os mais fáceis. Decole e voe cerca de 1 km.",
    trust: "ok",
    pins: [{ id: "landmark-011", label: "Aeroporto VCIA" }],
  },
  "challenging-tank": {
    how: "O Rhino fica na base aérea de Mile Zero. Atire nos soldados ali mesmo; não precisa fugir com ele.",
    trust: "ok",
    pins: [{ id: "L354", label: "Mile Zero" }],
  },
  sneakthief: {
    how: "Entre sem ninguém ver, com a Snap Gun. Desligue o alarme e as gravações, ache o código e abra o cofre dos fundos. A Richardson é uma boa escolha.",
    trust: "ok",
    pins: [{ id: "smash-n-grab-011", label: "Richardson" }],
  },
  "maximum-withdrawal": {
    how: "Os cofres-fortes abrem no Capítulo 4, com That's Where the Money Is. Siga um carro-forte até o banco e entre com o cofre aberto. Os 100% pedem os 8.",
    trust: "ok",
  },
  "classic-blitz-play": {
    how: "Roube um carro-forte e despiste a polícia. Dois guias dizem que um cofre-forte de banco também libera.",
    trust: "ok",
  },
  "goodtime-state": { how: "Sobrevoe as áreas ainda cinzentas do mapa. De avião é bem mais rápido.", trust: "ok" },
  "pest-control": {
    how: "Uma operação por gangue basta. O menu Progresso, em Gangues, mostra quais faltam. Leve tudo na primeira visita: os itens demoram a voltar e os 100% pedem as 39.",
    trust: "ok",
    route: "gangues",
  },
  "in-the-beginning": {
    how: "Peça um Apple Martini no bar da cobertura do Ocean View, em Ocean Beach. Os guias divergem sobre beber no balcão ou na mesa do canto: se não sair num, tente no outro.",
    trust: "split",
    pins: [{ id: "bar-057", label: "Bar da cobertura" }],
  },
  "capital-offense": {
    how: "Precisa do Key Cloner, da missão do Zorrusso do Randy (Capítulo 3). De dia, vá à Sunrise Premium Autos, em Southside, entre o aeroporto e Peacock Bay. Clone a chave do Banshee azul, mire no meio da vitrine e acelere.",
    trust: "ok",
  },
  "lets-go-bowling": {
    how: "É uma operação da Kolt & Associates no boliche abandonado de Port Gellhorn. Pegue os 3 itens e despiste a polícia.",
    trust: "ok",
    pins: [{ id: "gang-operation-004", label: "Kingpin Bowling" }],
  },
  "personal-best": {
    how: "Treine com os dois juntos na academia, para subir a Força dos dois de uma vez.",
    trust: "ok",
  },
  "actions-speak": {
    how: "Conta boa ou má ação, então sai jogando. Cuidado com o perfil Irredeemable: ele é permanente.",
    trust: "ok",
  },
  "bad-luck": {
    how: "Depois de Credit Check (Capítulo 3), vá sozinho com Lucia. Entre pelos fundos, renda os funcionários, esvazie todas as gavetas e fuja a pé. Entrar num veículo ou levar Jason anula.",
    trust: "ok",
    pins: [{ id: "payday-loan-004", label: "Payday Loans" }],
  },
  "truth-is-out-there": {
    how: "Sozinho, depois das 2h da manhã, procure um carro com as luzes piscando na estrada perto do Starlet Motel. Siga a trilha, fale com a mulher e volte ao carro. Não apareceu? Tente em outra noite.",
    trust: "ok",
    pins: [
      { id: "random-event-016", label: "Carro suspeito (relato 1)" },
      { id: "random-event-291", label: "Carro suspeito (relato 2)" },
    ],
  },
  "ten-pin": {
    how: "Numa calçada cheia, como a de Ocean Beach, passe de moto chutando. São 10 em 60 segundos.",
    trust: "ok",
  },
  "dime-on-dollar": {
    how: "É um total acumulado: vem dos bancos e dos Payday Loans. Um único cofre-forte grande pode render mais de US$ 200 mil.",
    trust: "ok",
  },
  "treat-yo-self": { how: "Total acumulado. Armas, peças de carro e tatuagens gastam rápido.", trust: "ok" },
  "little-boxes": { how: "Pelo aplicativo Vice City Real Estate. As 8 somam cerca de US$ 160 mil.", trust: "ok" },
  "on-the-spot": {
    how: "Leve carros roubados à oficina do Moses ou a um Pay 'n' Spray e registre.",
    trust: "ok",
    pins: [{ id: "fence-007", label: "Moses" }],
  },
};
