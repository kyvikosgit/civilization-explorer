// 11/29 번역 AR 뷰어(translate.html)용 전시장 해설판 — 판마다: 인식 타깃 이름 · 사진(정면) 크기 · 바탕색 · 글 덩어리(사진 화소 자리) · 번역문
//   새 판 추가: 정면 사진 → tools/xr8/make_panel_targets.mjs(image-targets-tr/<id>.json) → 여기 한 덩어리
//   blocks: { box: [x0, y0, x1, y1](사진 화소), kind: 'title' | 'body' | 'rule', ko, en, ja, zh } — body 는 문단 배열(문단 사이 한 줄)
window.M100_PANELS = [
  {
    id: 'p_corridor', name: '변화의 복도 도입', size: [1500, 2000], bg: '#D9D0C5', ink: '#1C1A18', clean: 'panel_corridor_clean.jpg',   /* clean = 글자 지운 실제 판 사진(위 밝고 아래 어두운 벽 그대로) — 번역 칸 바탕 */
    blocks: [
      { kind: 'title', box: [205, 495, 1310, 800],
        ko: '시대는 이미,\n변하고 있었다',
        en: 'The times\nwere already changing',
        ja: '時代はすでに、\n変わりはじめていた',
        zh: '时代早已\n开始改变' },
      { kind: 'body', box: [205, 920, 1320, 1745],
        ko: ['이 복도는 1860년부터 1874년 인상파가 탄생하기 직전까지, 도시와 사람들의 삶이 어떻게 바뀌고 있는지를 보여준다.',
             '당시 파리는 까페문화가 발달했는데, 특히 까페 게르부아는 예술가들의 아지트였다. 그들 중 바티뇰파라 불리던 화가들의 상당수가 훗날 인상파 화가들로 성장한다. 1867년 파리 만국 박람회에는 일본이 처음 공식 참여해 새로운 문화를 전파했다.',
             '산업혁명으로 철도, 항만, 통신이 발전하며 무역의 범위는 넓어지고 세상은 좁아졌다. 금속튜브 물감의 등장으로 화가들은 야외에서 훨씬 수월하게 그림을 그릴 수 있었고, 사진기술의 발전은 화가들에게 그림에 대한 새로운 고민을 하게 했다.',
             '시민사회의 성숙과 산업혁명이 세상을 바꾸는 동안에도, 살롱은 여전히 과거에 머물러 있었다.',
             '하지만 새로운 예술은 이미 살롱 밖에서 태동하고 있었다.'],
        en: ['This corridor shows how the city and people’s lives were changing from 1860 until 1874, just before Impressionism was born.',
             'Café culture flourished in Paris at the time, and the Café Guerbois in particular was a hideout for artists. Many of the painters known as the Batignolles group would later become the Impressionists. At the 1867 Paris Exposition Universelle, Japan took part officially for the first time and spread a new culture.',
             'With the Industrial Revolution, railways, ports and communications developed; the reach of trade widened and the world grew smaller. Paint in metal tubes made it far easier for painters to work outdoors, and advances in photography made them rethink what painting was for.',
             'Yet while a maturing civil society and the Industrial Revolution were changing the world, the Salon remained stuck in the past.',
             'But a new art was already stirring outside the Salon.'],
        ja: ['この回廊は、1860年から印象派が誕生する直前の1874年までに、都市と人々の暮らしがどのように変わっていったのかを見せてくれる。',
             '当時のパリではカフェ文化が栄え、なかでもカフェ・ゲルボワは芸術家たちのたまり場だった。そこに集ったバティニョール派と呼ばれる画家たちの多くが、のちに印象派の画家へと成長する。1867年のパリ万国博覧会には日本が初めて公式に参加し、新しい文化を広めた。',
             '産業革命によって鉄道・港・通信が発達し、交易の範囲は広がり、世界は狭くなった。金属チューブ入り絵の具の登場で画家たちは屋外でずっと楽に絵を描けるようになり、写真技術の発達は画家たちに絵画とは何かを改めて問いかけた。',
             '市民社会の成熟と産業革命が世界を変えていくあいだも、サロンは相変わらず過去にとどまっていた。',
             'しかし新しい芸術は、すでにサロンの外で胎動していた。'],
        zh: ['这条长廊展示了从1860年到1874年印象派诞生之前，城市与人们的生活如何发生变化。',
             '当时巴黎咖啡馆文化兴盛，尤其是盖尔布瓦咖啡馆，更是艺术家们的聚集地。其中被称为巴蒂尼奥勒派的许多画家，后来都成长为印象派画家。在1867年巴黎世界博览会上，日本首次正式参展，传播了新的文化。',
             '随着工业革命，铁路、港口和通信得到发展，贸易范围不断扩大，世界变得越来越小。金属管装颜料的出现让画家们能更轻松地在户外作画，而摄影技术的发展则促使画家们重新思考绘画的意义。',
             '然而，即使在市民社会日趋成熟、工业革命改变世界的时候，沙龙依然停留在过去。',
             '但新的艺术，早已在沙龙之外萌动。'] },
    ],
  },
];
