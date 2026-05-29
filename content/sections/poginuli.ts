import type { SectionPage } from "./types";

export const poginuli: SectionPage = {
  slug: "poginuli",
  part: "Део 3",
  parent: "rat",
  order: 8,
  kicker: "Помен",
  title: "Погинули Сушичани",
  summary: `Ово је спомен оних Сушичана који су у годинама окупације и ослобођења положили животе — жртава албанских фашиста и палих бораца народноослободилачке војске.`,
  hero: {
    alt: `Камени споменик с упаљеним свећама, тишина и помен`,
    imagePrompt: `A simple stone memorial tablet with two small candle flames burning at its base, low relief carving of a laurel branch, soft diffused natural light, grey stone, solemn and quiet atmosphere, no legible text or letters anywhere on the stone; photographic; NO readable text or letters in image`,
    motionPrompt: `Candle flames at the base of a stone memorial flickering gently in a slow, barely perceptible breeze, faint wisps of smoke rising and dissolving; otherwise completely still; solemn, ~5 second seamless loop`,
  },
  blocks: [
    {
      kind: `paragraph`,
      text: `Стари монограф Крста Г. Крстић у поглављу 3.3 именује оне Сушичане чији су животи угашени у вртлогу Другог светског рата. Четворица Срба из Сушице убијена су без икаквог повода — само зато што су Срби — од стране албанских фашиста-балиста, у циљу застрашивања и расељавања народа. Њихова имена нису забележена у сачуваном тексту. Поред тих анонимних жртава, монографија именом бележи двојицу палих бораца народноослободилачке војске.`,
    },
    {
      kind: `list`,
      ordered: false,
      items: [
        `Боривоје Андрејевић — пао у Дреници као добровољац НОВЈ, за време велике побуне албанских фашиста-балиста`,
        `Рамадан Краснићи, син Јашара Краснићија — добровољац НОВЈ, погинуо 6. априла 1945. у борби за ослобођење Сарајева`,
      ],
    },
    {
      kind: `paragraph`,
      text: `Четворица Сушичана убијених од стране балиста нису именована у сачуваном тексту монографије — она остају у нашем помену без имена, но не без сећања.`,
    },
    {
      kind: `pullquote`,
      text: `Нико од Срба није напустио Сушицу за то време, а исто тако, познато је да нико од Сушичана није прешао у ислам ни у доба робовања под Турцима, што Србе у Сушици чини поносним.`,
      cite: `Крста Г. Крстић, Сушица код Грачанице, 1998.`,
    },
    {
      kind: `paragraph`,
      text: `Нека им је вечна слава и хвала.`,
    },
  ],
  sources: [
    `pdf-extract/text/page-052-R.md`,
    `pdf-extract/text/page-053-R.md`,
  ],
};
