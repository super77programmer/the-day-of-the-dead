export type PresentationStop={
  id:string;
  stopIds:string[];
  topic:string;
  heading:string;
  leadQuestion:string;
  talkingPoints:string[];
  qaPrompt:{question:string;answer:string}[];
};

export const presentationTopics:PresentationStop[]=[
  {
    id:'overview',
    stopIds:['threshold','gate','street','plazuela'],
    topic:'1 · What It Is',
    heading:'What is Día de Muertos & Which Culture Celebrates It?',
    leadQuestion:'Why is this celebration joyful rather than gloomy?',
    talkingPoints:[
      'Mexican cultural holiday (Nov 1–2) blending Indigenous Mesoamerican remembrance traditions (Aztec/Nahua views of life and death) with Catholic All Saints’ and All Souls’ Days.',
      'Nov 1 (Día de los Angelitos) honors children who passed away; Nov 2 honors adults with music, marigold paths, and favorite family meals.',
      'Today it is also widely celebrated across the United States — especially in California, Texas, Arizona, Illinois, and Colorado — blending family altars with public art festivals.',
    ],
    qaPrompt:[
      {
        question:'Is Día de Muertos meant to be scary like Halloween?',
        answer:'No — although both fall around late October and early November and use skeletons, Día de Muertos is a warm reunion celebrating loved ones’ lives rather than fear or horror.',
      },
      {
        question:'What do the marigold petals (cempasúchil) along the street represent?',
        answer:'Their bright orange-gold color and strong scent are traditionally said to guide spirits back home to their family’s altar.',
      },
    ],
  },
  {
    id:'ofrenda',
    stopIds:['altar','threshold-courtyard','workshop','kitchen','preparation'],
    topic:'2 · The Ofrenda',
    heading:'Inside a Traditional Ofrenda (Home Altar)',
    leadQuestion:'What do families place on the altar — and why does each item matter?',
    talkingPoints:[
      'Photographs & keepsakes: remembering who is being honored so their stories stay alive in the family.',
      'Four elements of nature: Candlelight (fire), Paper banners / Papel picado (wind), Glass of water (water to quench spirits’ thirst), and Pan de muerto / favorite foods (earth).',
      'Salt & Copal incense: salt symbolizes purification, while aromatic copal resin and marigolds welcome guests warmly.',
    ],
    qaPrompt:[
      {
        question:'Why are there often three tiers on an ofrenda?',
        answer:'Many three-level altars symbolize heaven, earth, and the underworld — or the stages connecting living families with those remembered.',
      },
      {
        question:'Why do families place favorite foods like pan de muerto or hot chocolate?',
        answer:'Cooking what a loved one enjoyed in life turns remembrance into a shared family meal rather than sadness.',
      },
    ],
  },
  {
    id:'family-coco',
    stopIds:['celebration','plaza','parade','procession','market','canal'],
    topic:'3 · Family, Music & Blending',
    heading:'Family Memories, Music & US Cultural Blending',
    leadQuestion:'How do elder stories, music, and public parades work together?',
    talkingPoints:[
      'Grandparents and elders (like the grandmother in our courtyard holding a keepsake photo) pass down songs, recipes, and family history.',
      'In films and community celebrations alike, music — especially acoustic guitar and mariachi — symbolizes keeping memory alive across generations.',
      'Cultural Blending Timeline: Since the 1970s (Chicano art movements like Self Help Graphics in LA), Mexican-American communities grew public exhibitions and festivals across the US through 2021 and beyond.',
    ],
    qaPrompt:[
      {
        question:'What is the difference between home remembrance and city parades?',
        answer:'Home altars and midnight cemetery vigils are quiet and personal, while public Catrina parades and workshops share Mexican folk art with the whole community.',
      },
      {
        question:'What are Alebrijes and La Catrina?',
        answer:'La Catrina began as José Guadalupe Posada’s satirical skeleton engraving reminding everyone death is equal; Alebrijes are vivid folk-art creatures popular as imaginative spirit guides.',
      },
    ],
  },
  {
    id:'cemetery',
    stopIds:['cemetery','tomb','tombs','garden'],
    topic:'4 · Cemetery & Lantern',
    heading:'Cemetery Vigils & Our Sky-Bridge Lantern',
    leadQuestion:'Why do families gather in cemeteries at night with flowers and guitars?',
    talkingPoints:[
      'Families clean gravesites, outline them with marigold petals, light hundreds of veladora candles, and sing favorite songs until dawn.',
      'At our 3D cemetery memorial table, lighting and releasing a lantern connects the Living World to the World of the Dead across a bridge of marigold petals in the sky.',
      'Watch how the lantern crosses into the Afterworld, meets the remembered loved one at Ofrenda Customs, and accompanies them to the Grand Concert.',
    ],
    qaPrompt:[
      {
        question:'Why do skeletons smile in Día de Muertos folk art?',
        answer:'Smiling calaveras reflect affection, humor, and respect for loved ones — showing that death is part of life’s cycle, not the end of love.',
      },
    ],
  },
  {
    id:'underworld',
    stopIds:['underworld','terrace','overlook','customs','concert','portraits','falls-terrace','waterfalls'],
    topic:'5 · Afterworld & Sightline',
    heading:'World of the Dead: Looking Down & Tracing the Lantern',
    leadQuestion:'What happens once your lantern crosses the Marigold Sky-Bridge?',
    talkingPoints:[
      'El Mirador Overlook: From the Afterworld balcony, look straight down 80 meters to see living family mourners still gathered around the glowing cemetery altar below.',
      'Ofrenda Customs & Hall of Portraits: Explores the cultural idea that remembering stories keeps loved ones radiant, while forgotten stories fade (El Olvido).',
      'Grand Concert & Guitarist: Track the remembered loved one carrying your named lantern through the expanded city straight to the stage where the lead guitarist and band celebrate together.',
    ],
    qaPrompt:[
      {
        question:'Where is our group’s playable math-function game and project showcase?',
        answer:'Open the dedicated Group Project Game link (after the tour or from the presenter bar) — kept separate so our live cultural tour flows smoothly!',
      },
    ],
  },
];

export function presentationTopicFor(stopId:string,inUnderworld=false):PresentationStop{
  if(inUnderworld)return presentationTopics[presentationTopics.length-1];
  return presentationTopics.find(t=>t.stopIds.includes(stopId))??presentationTopics[0];
}
