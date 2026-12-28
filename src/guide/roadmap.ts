import type { Trust } from "./types";

export type Step = { id: string; text: string };
export type Phase = { id: string; title: string; lead: string; steps: Step[]; warn?: { text: string; trust: Trust }[] };

export const PHASES: Phase[] = [
  {
    id: "sempre",
    title: "Desde o primeiro minuto",
    lead: "Hábitos que poupam dezenas de horas no fim.",
    steps: [
      { id: "s-scan", text: "Escaneie com o WAiNK todo veículo diferente que passar. Meta: 200 modelos." },
      { id: "s-animais", text: "Estude animais com o binóculo quando cruzar com eles. Meta: 100." },
      { id: "s-armas", text: "Pegue na mão toda arma nova, mesmo que largue em seguida. Meta: 50." },
      { id: "s-marcar", text: "Quebrou um flamingo ou pegou uma carta? Marque no nosso mapa na hora." },
      { id: "s-save", text: "Guarde um save manual separado por capítulo. Não existe repetição de missão." },
    ],
    warn: [
      { text: "Qualquer cheat desliga os troféus naquela sessão.", trust: "ok" },
      { text: "Ícone de ampulheta é missão com prazo. Faça assim que aparecer.", trust: "ok" },
      { text: "O perfil criminal Irredeemable é permanente. Não deixe chegar lá.", trust: "ok" },
    ],
  },
  {
    id: "cap1",
    title: "Capítulo 1: Key Lento",
    lead: "Termina em Tourist Trap, que é um ponto sem volta.",
    steps: [
      {
        id: "c1-meditar",
        text: "Na manhã depois de Down to Earth, medite com Lucia na varanda. Ajuda, mas não é obrigatório.",
      },
      { id: "c1-cal", text: "Vença o desafio de pesca do Cal, depois de Feng Shui." },
      { id: "c1-kenton", text: "Depois de Island Dreams, faça La Noche e Ética Laxa, os primeiros naufrágios." },
      {
        id: "c1-flush",
        text: "Escaneie o cartaz No Flushers em Corsair Key e faça The Final Flush. Dá fôlego permanente.",
      },
      { id: "c1-kirk", text: "Pegue o panfleto do Skunk Ape e ligue para o Kirk. A primeira caçada é à noite." },
      {
        id: "c1-shirley",
        text: "Se quiser, faça os dois favores da Shirley. Não contam para troféu e somem no fim do capítulo.",
      },
      {
        id: "c1-dinheiro",
        text: "Antes de Tourist Trap, guarde US$ 5.000 na Family Savings. O resto do dinheiro é apagado.",
      },
    ],
  },
  {
    id: "cap2",
    title: "Capítulo 2: Port Gellhorn",
    lead: "Coffee Break libera os dois personagens e abre boa parte do extra.",
    steps: [
      { id: "c2-bret", text: "Comece os baralhos do Bret com Jason, depois de Coffee Break." },
      { id: "c2-kyle", text: "Leia o panfleto de piloto no Starlet Motel e ligue para o Kyle." },
      { id: "c2-alvan", text: "Examine os cartazes de desaparecidos e entre no galpão em frente ao Moses." },
      { id: "c2-billy", text: "Faça as missões do Billy conforme aparecerem." },
      { id: "c2-ufo", text: "Procure o OVNI perto do Starlet Motel, sozinho, depois das 2h." },
      { id: "c2-tiro", text: "O Rodgers Ranch fica aqui do lado: tire os 24 ouros." },
      { id: "c2-boliche", text: "Limpe o Kingpin Bowling. Fecha um troféu e uma gangue." },
    ],
    warn: [
      {
        text: "Faça a dança da Vicki e as cartas do capítulo antes de Checking Out. Um guia diz que a carta dela some.",
        trust: "split",
      },
    ],
  },
  {
    id: "cap3",
    title: "Capítulo 3: Vice City",
    lead: "Credit Check abre bancos e Payday Loans. Aqui começa o dinheiro de verdade.",
    steps: [
      { id: "c3-yago", text: "Race Against Yago tem prazo. Corra assim que a ampulheta aparecer." },
      { id: "c3-cloner", text: "Pegue o Key Cloner com o Randy e saia com o Banshee azul pela vitrine." },
      { id: "c3-lucia", text: "Só com Lucia: missões do Andy e o Payday Loans de Little Cuba, fugindo a pé." },
      { id: "c3-tyrone", text: "Só com Jason: laboratórios do Tyrone." },
      { id: "c3-audacity", text: "Ache o Papa Audacity no sul de Ocean Beach. São 6 missões." },
      { id: "c3-dodos", text: "Procure os ativistas no Oceanarium. São 4 missões dos Dodos Rising." },
      { id: "c3-bancos", text: "Passe pelos 22 bancos, 7 Payday Loans e pelas joalherias, vendendo o que levar." },
      {
        id: "c3-kenton",
        text: "Faça Maritime Dispute para o troféu do Kenton e abra os dois últimos pontos de mergulho.",
      },
    ],
    warn: [
      {
        text: "Se Race Against Yago expirar, um guia diz que Strangers & Freaks fica travado; a maioria diz que não. Na dúvida, não arrisque.",
        trust: "split",
      },
    ],
  },
  {
    id: "cap4",
    title: "Capítulos 4 e 5: até os créditos",
    lead: "Sunset encerra o Capítulo 4. Faça os extras com prazo antes.",
    steps: [
      { id: "c4-cofres", text: "Faça That's Where the Money Is e roube os 8 cofres-fortes." },
      { id: "c4-pete", text: "Com Jason, faça as entregas do Pilot Pete no aeródromo Sundown." },
      { id: "c4-randy", text: "Termine a lista do Randy até Delivery Day." },
      { id: "c4-shayna", text: "Atenda a ligação da Shayna com Lucia. Tem prazo, mas não conta para troféu." },
      { id: "c4-poupanca", text: "Quer o melhor final? Guias pedem US$ 2 milhões na Family Savings antes do fim." },
      { id: "c4-save", text: "Faça um save separado antes da última missão." },
    ],
  },
  {
    id: "pos",
    title: "Depois dos créditos",
    lead: "Abra a aba 100% e feche o que falta, nesta ordem.",
    steps: [
      { id: "p-pontes", text: "Avião: siga a rota Sob as pontes. Você revela o mapa ao mesmo tempo." },
      { id: "p-drones", text: "Faça os 14 locais de drone e as meditações que faltam: vários ficam perto." },
      { id: "p-barco", text: "Barco: naufrágios que sobraram e descobertas submarinas na mesma saída." },
      { id: "p-carro", text: "Carro: flamingos, cestas, WAiNK e cartas, um distrito por vez." },
      { id: "p-tiro", text: "Ouro no Griffin, corridas, sinuca e minigolfe." },
      { id: "p-desafios", text: "Por último os desafios, até 70. Muitos já vão estar prontos." },
    ],
  },
];
