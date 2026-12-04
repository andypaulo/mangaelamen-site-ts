import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { PrismaClient } from '../src/backend/generated/prisma/client.js';
import { PrismaLibSql } from '@prisma/adapter-libsql';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run seed in production environment (NODE_ENV=production).');
  process.exit(1);
}

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? 'file:./prisma/database.db',
});

const prisma = new PrismaClient({ adapter });

const IMAGES_DIR = path.resolve(process.cwd(), 'src/frontend/public/images');

interface CategorySeed {
  name: string;
  slug: string;
}

interface SeriesSeed {
  seriesName: string;
  slug: string;
  author: string;
  publisher: string;
  categorySlug: string;
  genres: string;
  baseYear: number;
  basePrice: number;
  premisse: string;
  volumes: Array<{
    volume: number;
    isbn: string | null;
    pageCount: number | null;
    arcNote: string;
    stock: number;
  }>;
}

const CATEGORIES: CategorySeed[] = [
  { name: 'Shonen', slug: 'shonen' },
  { name: 'Seinen', slug: 'seinen' },
  { name: 'Shojo', slug: 'shojo' },
  { name: 'Fantasia', slug: 'fantasia' },
  { name: 'Terror', slug: 'terror' },
  { name: 'Esporte', slug: 'esporte' },
  { name: 'Slice of Life', slug: 'slice-of-life' },
  { name: 'Aventura', slug: 'aventura' },
];

const SERIES_CATALOG: SeriesSeed[] = [
  {
    seriesName: 'Naruto',
    slug: 'naruto',
    author: 'Masashi Kishimoto',
    publisher: 'Panini',
    categorySlug: 'shonen',
    genres: 'Ação, Aventura, Artes Marciais',
    baseYear: 2015,
    basePrice: 29.9,
    premisse: 'Na Vila Oculta da Folha, o jovem Naruto Uzumaki carrega o estigma de abrigar uma criatura selada dentro de si e sonha em conquistar o respeito de todos como Hokage.',
    volumes: [
      { volume: 1, isbn: '9798664916201', pageCount: 80, arcNote: 'Os primeiros passos na Academia Ninja, o teste dos guizos com Kakashi e a formação do Time 7 ao lado de Sasuke e Sakura.', stock: 24 },
      { volume: 2, isbn: '9784088737287', pageCount: 173, arcNote: 'A primeira missão fora da vila leva o grupo ao País das Ondas, colocando os recém-formados genins diante de assassinos experientes.', stock: 18 },
      { volume: 3, isbn: '9781540550460', pageCount: 64, arcNote: 'O confronto na ponte contra Zabuza e Haku testa os limites do trabalho em equipe e desperta um poder oculto.', stock: 12 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'De volta à vila, novos competidores chegam para os exames Chunin e elevam a tensão entre as nações ninja.', stock: 2 },
    ],
  },
  {
    seriesName: 'One Piece',
    slug: 'one-piece',
    author: 'Eiichiro Oda',
    publisher: 'Panini',
    categorySlug: 'aventura',
    genres: 'Aventura, Ação, Fantasia',
    baseYear: 2012,
    basePrice: 31.9,
    premisse: 'Monkey D. Luffy zarpa pelos mares em busca do lendário tesouro deixado pelo Rei dos Piratas, reunindo uma tripulação excêntrica e leal.',
    volumes: [
      { volume: 1, isbn: '9781421536255', pageCount: null, arcNote: 'O garoto com corpo de borracha inicia sua jornada no East Blue, enfrenta piratas locais e encontra o espadachim Roronoa Zoro.', stock: 30 },
      { volume: 2, isbn: '9788411406727', pageCount: 568, arcNote: 'Nami entra em cena em uma ilha dominada por Buggy, o Palhaço, exigindo improviso e coragem para proteger um vilarejo.', stock: 20 },
      { volume: 3, isbn: '9788411406734', pageCount: null, arcNote: 'Na vila de Usopp, uma trama silenciosa ameaça uma jovem herdeira e obriga o grupo a defender a costa ao amanhecer.', stock: 15 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'A batalha contra o bando do Gato Preto se intensifica enquanto o bando precisa garantir seu primeiro navio de verdade.', stock: 9 },
    ],
  },
  {
    seriesName: 'Berserk',
    slug: 'berserk',
    author: 'Kentaro Miura',
    publisher: 'Panini',
    categorySlug: 'seinen',
    genres: 'Fantasia Sombria, Ação, Drama',
    baseYear: 2014,
    basePrice: 39.9,
    premisse: 'Em um mundo medieval brutal tomado por guerras e forças demoníacas, o espadachim solitário Guts vaga carregando uma lâmina colossal e uma marca amaldiçoada.',
    volumes: [
      { volume: 1, isbn: '9781648270765', pageCount: 250, arcNote: 'O Espadachim Negro surge em cidades corrompidas caçando apóstolos implacáveis com sua espada gigante e o pequeno elfo Puck.', stock: 14 },
      { volume: 2, isbn: '9781648272080', pageCount: 180, arcNote: 'Um confronto sangrento contra um conde monstruoso revela o preço das ambições humanas e da dor que move Guts.', stock: 11 },
      { volume: 3, isbn: '9781648272714', pageCount: 180, arcNote: 'As memórias da Era de Ouro começam a emergir, mostrando a infância dura do guerreiro nos campos de batalha.', stock: 7 },
      { volume: 4, isbn: '9781648273728', pageCount: 180, arcNote: 'O encontro decisivo com Griffith e o Bando do Falcão muda para sempre o destino do mercenário.', stock: 0 },
    ],
  },
  {
    seriesName: 'Death Note',
    slug: 'death-note',
    author: 'Tsugumi Ohba',
    publisher: 'JBC',
    categorySlug: 'seinen',
    genres: 'Suspense, Mistério, Psicológico',
    baseYear: 2013,
    basePrice: 34.9,
    premisse: 'Ao encontrar um caderno sobrenatural capaz de ceifar vidas, o brilhante estudante Light Yagami decide remodelar o mundo segundo sua própria noção de justiça.',
    volumes: [
      { volume: 1, isbn: '9781417697892', pageCount: 200, arcNote: 'Light descobre as regras do caderno sob o olhar curioso do shinigami Ryuk, atraindo a atenção imediata do detetive L.', stock: 22 },
      { volume: 2, isbn: '9782505000426', pageCount: 200, arcNote: 'O jogo de gato e rato se fecha quando agentes investigam os suspeitos no Japão e cada movimento precisa ser calculado.', stock: 16 },
      { volume: 3, isbn: '9782505000792', pageCount: 198, arcNote: 'Light ingressa na universidade e enfrenta L frente a frente em uma disputa psicológica cheia de armadilhas.', stock: 10 },
      { volume: 4, isbn: '9786055381059', pageCount: 206, arcNote: 'Um segundo usuário do caderno entra no tabuleiro e ameaça expor segredos cuidadosamente ocultados.', stock: 8 },
    ],
  },
  {
    seriesName: 'Fullmetal Alchemist',
    slug: 'fullmetal-alchemist',
    author: 'Hiromu Arakawa',
    publisher: 'JBC',
    categorySlug: 'fantasia',
    genres: 'Fantasia, Aventura, Ação',
    baseYear: 2016,
    basePrice: 36.9,
    premisse: 'Após pagarem um preço terrível ao tentar quebrar o maior tabu da alquimia, os irmãos Edward e Alphonse Elric buscam a Pedra Filosofal para recuperar seus corpos.',
    volumes: [
      { volume: 1, isbn: null, pageCount: null, arcNote: 'Os irmãos Elric chegam à cidade de Liore e desmascaram milagres forjados por um líder religioso com segundas intenções.', stock: 19 },
      { volume: 2, isbn: '9781591169239', pageCount: null, arcNote: 'Uma viagem de trem tumultuada e o encontro com o alquimista Shou Tucker revelam o lado mais sombrio da pesquisa estatal.', stock: 14 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'Caçados por um misterioso vingador com cicatriz no rosto, Edward e Alphonse retornam à cidade natal para reparar suas armaduras e próteses.', stock: 12 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'Pistas ocultas na biblioteca central levam os irmãos a um laboratório abandonado cheio de segredos militares.', stock: 6 },
    ],
  },
  {
    seriesName: 'Vagabond',
    slug: 'vagabond',
    author: 'Takehiko Inoue',
    publisher: 'Panini',
    categorySlug: 'seinen',
    genres: 'Histórico, Artes Marciais, Drama',
    baseYear: 2016,
    basePrice: 44.9,
    premisse: 'No Japão do início do período Edo, o impetuoso Shinmen Takezo abandona sua vila e adota o nome Miyamoto Musashi em busca do verdadeiro significado da força.',
    volumes: [
      { volume: 1, isbn: '9781421520544', pageCount: 728, arcNote: 'Sobrevivente da batalha de Sekigahara, Takezo retorna ferido e precisa escapar da perseguição implacável de sua própria aldeia.', stock: 13 },
      { volume: 2, isbn: '9781421522449', pageCount: 632, arcNote: 'Guiado pelo monge Takuan, o jovem renasce como Musashi e parte rumo a Kyoto para desafiar a famosa escola Yoshioka.', stock: 9 },
      { volume: 3, isbn: '9781421522456', pageCount: 616, arcNote: 'Duelos intensos contra monges lanceiros e mestres tradicionais testam não apenas sua técnica, mas sua mente inquieta.', stock: 7 },
      { volume: 4, isbn: '9781421522463', pageCount: 664, arcNote: 'Enquanto Musashi afia seu espírito, a trajetória paralela de Sasaki Kojiro começa a se desenhar.', stock: 3 },
    ],
  },
  {
    seriesName: 'Chainsaw Man',
    slug: 'chainsaw-man',
    author: 'Tatsuki Fujimoto',
    publisher: 'Panini',
    categorySlug: 'shonen',
    genres: 'Ação, Fantasia Sombria, Sobrenatural',
    baseYear: 2021,
    basePrice: 34.9,
    premisse: 'Endividado e vivendo à margem da sociedade, Denji faz um pacto com seu pequeno demônio-motosserra Pochita e passa a atuar como caçador oficial em Tóquio.',
    volumes: [
      { volume: 1, isbn: '9788828717508', pageCount: 192, arcNote: 'Denji ganha uma segunda chance brutal e é recrutado pela enigmática Makima para a Divisão Especial de Segurança Pública.', stock: 28 },
      { volume: 2, isbn: '9783770428489', pageCount: 192, arcNote: 'Ao lado de Aki e Power, o protagonista encara o Demônio Morcego e percebe que os combates exigem mais do que força bruta.', stock: 21 },
      { volume: 3, isbn: '9781974709953', pageCount: 192, arcNote: 'Preso em um hotel onde o tempo e os andares se repetem sem fim, o esquadrão enfrenta uma ameaça sufocante.', stock: 17 },
      { volume: 4, isbn: '9781974717279', pageCount: 192, arcNote: 'Um ataque coordenado surpreende os caçadores em pleno dia, testando a sobrevivência da divisão.', stock: 15 },
    ],
  },
  {
    seriesName: 'Jujutsu Kaisen',
    slug: 'jujutsu-kaisen',
    author: 'Gege Akutami',
    publisher: 'Panini',
    categorySlug: 'shonen',
    genres: 'Ação, Sobrenatural, Fantasia',
    baseYear: 2020,
    basePrice: 33.9,
    premisse: 'Para salvar colegas de uma maldição letal, o estudante Yuji Itadori engole um objeto amaldiçoado e passa a dividir o corpo com o temido Sukuna.',
    volumes: [
      { volume: 1, isbn: '9788467940657', pageCount: 192, arcNote: 'Yuji conhece Megumi Fushiguro e o professor Satoru Gojo, entrando para o Colégio Técnico de Feitiçaria de Tóquio.', stock: 26 },
      { volume: 2, isbn: '9788467941562', pageCount: null, arcNote: 'Uma missão em um centro de detenção sai do controle diante de uma maldição de nível especial.', stock: 19 },
      { volume: 3, isbn: '9781974710041', pageCount: 192, arcNote: 'Treinando em segredo após um choque traumático, Yuji investiga incidentes bizarros ligados a transfigurações humanas.', stock: 14 },
      { volume: 4, isbn: '9788467942699', pageCount: 200, arcNote: 'O confronto com Mahito aproxima Yuji do feiticeiro Kento Nanami e prepara o terreno para o evento de intercâmbio.', stock: 11 },
    ],
  },
  {
    seriesName: 'Spy x Family',
    slug: 'spy-x-family',
    author: 'Tatsuya Endo',
    publisher: 'Panini',
    categorySlug: 'slice-of-life',
    genres: 'Comédia, Ação, Slice of Life',
    baseYear: 2020,
    basePrice: 32.9,
    premisse: 'Para cumprir uma missão diplomática delicada, o espião Twilight monta uma família de fachada sem saber que sua esposa é assassina e sua filha adotiva lê mentes.',
    volumes: [
      { volume: 1, isbn: '9781974715466', pageCount: 220, arcNote: 'Loid Forger adota a pequena Anya e firma um casamento por conveniência com Yor para garantir a vaga no prestigioso Colégio Eden.', stock: 34 },
      { volume: 2, isbn: '9788418450549', pageCount: 200, arcNote: 'A entrevista escolar e os primeiros dias de aula de Anya colocam a rotina improvisada da família Forger à prova.', stock: 25 },
      { volume: 3, isbn: '9788418562235', pageCount: 200, arcNote: 'A visita do irmão ciumento de Yor exige uma atuação impecável durante um jantar repleto de desconfianças.', stock: 19 },
      { volume: 4, isbn: '9788418562884', pageCount: 192, arcNote: 'Um passeio em busca de um animal de estimação envolve a família em uma conspiração com cães treinados.', stock: 16 },
    ],
  },
  {
    seriesName: 'Fruits Basket',
    slug: 'fruits-basket',
    author: 'Natsuki Takaya',
    publisher: 'JBC',
    categorySlug: 'shojo',
    genres: 'Romance, Drama, Fantasia',
    baseYear: 2019,
    basePrice: 46.9,
    premisse: 'Acolhida na casa da tradicional família Sohma após perder a mãe, a gentil Tohru Honda descobre que seus anfitriões carregam a maldição do Zodíaco Chinês.',
    volumes: [
      { volume: 1, isbn: null, pageCount: null, arcNote: 'Tohru passa a morar com Yuki, Kyo e Shigure e tenta guardar o segredo das transformações inesperadas da família.', stock: 14 },
      { volume: 2, isbn: null, pageCount: null, arcNote: 'Outros integrantes dos Sohma aparecem, revelando feridas antigas, rivalidades e a dureza do controle de Akito.', stock: 10 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'As férias de primavera trazem momentos de aproximação, mas também expõem traumas ligados ao passado de Hatori e Momiji.', stock: 8 },
      { volume: 4, isbn: '9781975361723', pageCount: null, arcNote: 'Conflitos escolares e encontros inesperados testam a paciência de Kyo e fortalecem os laços de Tohru com suas amigas.', stock: 1 },
    ],
  },
  {
    seriesName: 'Haikyu!!',
    slug: 'haikyu',
    author: 'Haruichi Furudate',
    publisher: 'JBC',
    categorySlug: 'esporte',
    genres: 'Esporte, Comédia, Drama',
    baseYear: 2021,
    basePrice: 35.9,
    premisse: 'Determinado a superar sua baixa estatura nas quadras de vôlei, Shoyo Hinata entra no clube do colégio Karasuno e reencontra seu grande rival como colega de equipe.',
    volumes: [
      { volume: 1, isbn: null, pageCount: null, arcNote: 'Hinata e o levantador prodígio Tobio Kageyama precisam deixar o orgulho de lado para conquistar uma vaga no time titular.', stock: 22 },
      { volume: 2, isbn: null, pageCount: null, arcNote: 'Em uma partida amistosa contra a forte escola Aoba Johsai, o ataque rápido da dupla começa a chamar atenção.', stock: 16 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'A chegada do líbero Nishinoya e o retorno do ás Asahi preparam o Karasuno para o aguardado duelo contra o Nekoma.', stock: 12 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'A Batalha do Lixão coloca frente a frente estilos opostos e mostra o quanto a defesa do Karasuno ainda precisa evoluir.', stock: 9 },
    ],
  },
  {
    seriesName: 'Tokyo Ghoul',
    slug: 'tokyo-ghoul',
    author: 'Sui Ishida',
    publisher: 'Panini',
    categorySlug: 'terror',
    genres: 'Terror, Ação, Sobrenatural',
    baseYear: 2015,
    basePrice: 29.9,
    premisse: 'Após sobreviver a um ataque em Tóquio e receber um transplante incomum, o estudante Ken Kaneki passa a viver dividido entre o mundo humano e o dos ghouls.',
    volumes: [
      { volume: 1, isbn: null, pageCount: null, arcNote: 'Incapaz de digerir comida comum, Kaneki busca refúgio na cafeteria Anteiku sob a orientação de Touka e Yoshimura.', stock: 18 },
      { volume: 2, isbn: '9782723495622', pageCount: null, arcNote: 'Investigadores da CCG intensificam a caçada no vigésimo distrito, colocando mãe e filha em risco imediato.', stock: 13 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'A tensão entre os investigadores e os moradores da Anteiku explode em confrontos noturnos marcados por perdas.', stock: 9 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'Um ghoul conhecido como Gourmet se aproxima de Kaneki com intenções perturbadoras por trás de sua elegância.', stock: 0 },
    ],
  },
  {
    seriesName: 'Demon Slayer',
    slug: 'demon-slayer',
    author: 'Koyoharu Gotouge',
    publisher: 'Panini',
    categorySlug: 'fantasia',
    genres: 'Ação, Fantasia, Histórico',
    baseYear: 2020,
    basePrice: 29.9,
    premisse: 'Depois de ter sua família dizimada e ver sua irmã Nezuko transformada em oni, Tanjiro Kamado se torna caçador de demônios em busca de uma cura.',
    volumes: [
      { volume: 1, isbn: '9781961012332', pageCount: 208, arcNote: 'Guiado por Giyu Tomioka, Tanjiro enfrenta um treinamento rigoroso na montanha para dominar a Respiração da Água.', stock: 38 },
      { volume: 2, isbn: '9798798820634', pageCount: null, arcNote: 'Em suas primeiras missões oficiais, o jovem descobre o rastro de Muzan Kibutsuji em Asakusa.', stock: 27 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'Ao lado da médica Tamayo, Tanjiro e Nezuko enfrentam dois perseguidores poderosos armados com artes demoníacas.', stock: 20 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'Com a companhia de Zenitsu e Inosuke, o trio entra em uma mansão cheia de tambores e cômodos que mudam de direção.', stock: 14 },
    ],
  },
  {
    seriesName: 'Dragon Ball',
    slug: 'dragon-ball',
    author: 'Akira Toriyama',
    publisher: 'Panini',
    categorySlug: 'aventura',
    genres: 'Aventura, Comédia, Artes Marciais',
    baseYear: 2012,
    basePrice: 24.9,
    premisse: 'Vivendo isolado nas montanhas com a lembrança do avô, o pequeno Goku conhece Bulma e parte em uma jornada divertida atrás das sete Esferas do Dragão.',
    volumes: [
      { volume: 1, isbn: '9781417751693', pageCount: 368, arcNote: 'Goku e Bulma cruzam estradas improváveis, encontram o Mestre Kame e encaram o ladrão Oolong.', stock: 25 },
      { volume: 2, isbn: '9781569319215', pageCount: 376, arcNote: 'O grupo enfrenta o bandido Yamcha no deserto e tenta apagar as chamas da Montanha Frypan.', stock: 18 },
      { volume: 3, isbn: '9781569319222', pageCount: 192, arcNote: 'Após reunir as esferas, um pedido inesperado frustra os planos de Pilaf e leva Goku a treinar com o Mestre Kame.', stock: 12 },
      { volume: 4, isbn: '9781569319239', pageCount: 192, arcNote: 'Ao lado do rival Kuririn, Goku participa pela primeira vez do Grande Torneio de Artes Marciais.', stock: 10 },
    ],
  },
  {
    seriesName: 'Bleach',
    slug: 'bleach',
    author: 'Tite Kubo',
    publisher: 'Panini',
    categorySlug: 'shonen',
    genres: 'Ação, Sobrenatural, Fantasia',
    baseYear: 2016,
    basePrice: 49.9,
    premisse: 'Capaz de enxergar espíritos desde criança, o estudante Ichigo Kurosaki herda temporariamente os poderes de uma ceifeira de almas para proteger sua família.',
    volumes: [
      { volume: 1, isbn: '9798656897570', pageCount: 515, arcNote: 'O encontro com Rukia Kuchiki transforma a rotina de Ichigo na cidade de Karakura, colocando-o diante de Hollows perigosos.', stock: 16 },
      { volume: 2, isbn: null, pageCount: null, arcNote: 'Espíritos ligados a pessoas próximas, como Orihime e Chad, despertam habilidades inesperadas em meio aos ataques.', stock: 11 },
      { volume: 3, isbn: null, pageCount: null, arcNote: 'Um desafio proposto pelo quincy Uryu Ishida atrai centenas de criaturas espirituais para a cidade.', stock: 8 },
      { volume: 4, isbn: null, pageCount: null, arcNote: 'Ceifeiros de almas enviados da Soul Society chegam para prender Rukia e deixam Ichigo à beira da derrota.', stock: 6 },
    ],
  },
];

async function resolveCoverImage(slug: string, volume: number, isbn: string | null): Promise<string> {
  if (!isbn) return 'sem-foto.svg';

  const filename = `${slug}-vol-${volume}.jpg`;
  const targetPath = path.join(IMAGES_DIR, filename);

  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 100) {
    return filename;
  }

  const url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return 'sem-foto.svg';
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return 'sem-foto.svg';
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length <= 100) return 'sem-foto.svg';
    fs.writeFileSync(targetPath, buffer);
    return filename;
  } catch {
    return 'sem-foto.svg';
  }
}

async function main() {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  // 1. Users
  const customerSalt = await bcrypt.genSalt(10);
  const customerHash = await bcrypt.hash('cliente123', customerSalt);
  const customer = await prisma.user.upsert({
    where: { email: 'cliente@teste.com' },
    update: {},
    create: {
      name: 'Cliente Teste',
      email: 'cliente@teste.com',
      passwordHash: customerHash,
      role: 'CUSTOMER',
    },
  });

  const existingDefaultAddr = await prisma.address.findFirst({
    where: { userId: customer.id, isDefault: true },
  });
  if (!existingDefaultAddr) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: 'Casa',
        recipientName: 'Cliente Teste',
        cep: '01001000',
        street: 'Praça da Sé',
        number: '100',
        complement: 'Apto 12',
        neighborhood: 'Sé',
        city: 'São Paulo',
        state: 'SP',
        isDefault: true,
      },
    });
  }

  const adminSalt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', adminSalt);
  await prisma.user.upsert({
    where: { email: 'admin@teste.com' },
    update: {},
    create: {
      name: 'Admin Teste',
      email: 'admin@teste.com',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  // 2. Categories
  const categoryMap = new Map<string, number>();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { name: cat.name, slug: cat.slug },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  // 3. Products + Covers
  const withoutCover: string[] = [];
  let createdCount = 0;
  let existingCount = 0;

  for (const series of SERIES_CATALOG) {
    const categoryId = categoryMap.get(series.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug ${series.categorySlug}`);
    }

    for (const vol of series.volumes) {
      const name = `${series.seriesName} Vol. ${vol.volume}`;
      const existing = await prisma.product.findFirst({
        where: { name, deletedAt: null },
        select: { id: true, image: true },
      });

      const image = await resolveCoverImage(series.slug, vol.volume, vol.isbn);
      if (image === 'sem-foto.svg') {
        withoutCover.push(name);
      }

      if (existing) {
        existingCount += 1;
        continue;
      }

      const description = `${series.premisse}\n\nNeste volume ${vol.volume}: ${vol.arcNote}\n\nEdição em português publicada pela ${series.publisher}, ideal para colecionadores e novos leitores da série.`;
      const price = Number((series.basePrice + (vol.volume - 1) * 0.5).toFixed(2));

      await prisma.product.create({
        data: {
          name,
          description,
          price: Math.min(49.9, Math.max(24.9, price)),
          stock: vol.stock,
          image,
          categoryId,
          author: series.author,
          publisher: series.publisher,
          publicationYear: series.baseYear + (vol.volume - 1),
          pageCount: vol.pageCount,
          language: 'Português',
          isbn: vol.isbn,
          volume: vol.volume,
          seriesName: series.seriesName,
          genres: series.genres,
        },
      });
      createdCount += 1;
    }
  }

  const imageFiles = fs.readdirSync(IMAGES_DIR);
  const totalBytes = imageFiles.reduce((acc, f) => acc + fs.statSync(path.join(IMAGES_DIR, f)).size, 0);

  console.log(`Seed completed: ${createdCount} products created, ${existingCount} already existed.`);
  console.log(`Mangas without Open Library cover (using sem-foto.svg): ${withoutCover.length}`);
  if (withoutCover.length > 0) {
    console.log(withoutCover.join(', '));
  }
  console.log(`Images directory (${IMAGES_DIR}): ${imageFiles.length} files, ${(totalBytes / 1024).toFixed(1)} KB total.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
