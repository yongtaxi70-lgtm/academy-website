// 팝업 카드 만들기 + 배경 디자인 목록 (고칠 필요 없어요)
// 배경은 style.css 의 .pd-이름 에 그려져 있어요. 새 배경을 넣으려면 여기와 style.css 에 하나씩 추가하면 돼요.
export const DESIGNS = [
  { key: "forest", name: "딥그린 + 금색 테두리" },
  { key: "wave", name: "크림 + 청록 물결" },
  { key: "rainbow", name: "무지개 리본" },
  { key: "golddots", name: "딥그린 + 금색 점" },
  { key: "notebook", name: "노트 종이" },
  { key: "chalk", name: "칠판" },
  { key: "sunrise", name: "노을빛 해" },
  { key: "confetti", name: "색종이 축하" },
  { key: "night", name: "밤하늘 별" },
  { key: "geo", name: "도형 패턴" },
  { key: "snow", name: "겨울 눈송이" },
  { key: "pastel", name: "파스텔 물방울" }
];

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// [[ ]] 로 감싼 글자는 강조색으로 보여요
function richText(cls, text) {
  const p = el("div", cls);
  String(text || "").split(/(\[\[[^\]]+\]\])/).forEach((part) => {
    if (!part) return;
    const m = part.match(/^\[\[(.+)\]\]$/);
    if (m) p.appendChild(el("strong", "pop-hl", m[1]));
    else p.appendChild(document.createTextNode(part));
  });
  return p;
}

export function safeLink(url) {
  const u = String(url || "").trim();
  return /^(https?:\/\/|tel:)/i.test(u) ? u : "";
}

// 화면에 보여줄 배경을 골라요. 'random'(또는 빈 값)인 팝업은 열 때마다 다른 배경이 나와요.
// 한 화면에 여러 개가 뜨면 서로 겹치지 않게, 지난번 첫 배경과도 다르게 골라요.
export function pickDesigns(popups, lastKey) {
  const keys = DESIGNS.map((d) => d.key);
  const fixed = new Set(popups.map((p) => p.design).filter((k) => keys.includes(k)));
  let pool = mixTones(shuffle(keys.filter((k) => !fixed.has(k))));
  if (pool.length > 1 && pool[0] === lastKey) pool.push(pool.shift());
  let i = 0;
  return popups.map((p) => {
    if (keys.includes(p.design)) return p.design;
    if (!pool.length) pool = shuffle(keys.slice());
    return pool[i++ % pool.length];
  });
}
// 어두운 배경끼리 나란히 붙지 않게 밝은 것과 번갈아 놓아요
const DARK = ["forest", "golddots", "chalk", "night"];
function mixTones(list) {
  const dark = list.filter((k) => DARK.includes(k));
  const light = list.filter((k) => !DARK.includes(k));
  const out = [];
  const lightFirst = Math.random() < 0.6;
  while (dark.length || light.length) {
    const want = out.length % 2 === 0 ? lightFirst : !lightFirst;
    out.push((want ? light : dark).shift() || (want ? dark : light).shift());
  }
  return out;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// p: { title, body, linkUrl, linkText }, imageSrc: 사진 주소(선택)
export function popupCard(p, design, imageSrc) {
  const card = el("article", "pop-card pd-" + design);
  const inner = el("div", "pop-inner");
  const deco = el("div", "pop-deco");
  deco.setAttribute("aria-hidden", "true");
  card.appendChild(deco);
  if (imageSrc) {
    const img = el("img", "pop-img");
    img.src = imageSrc;
    img.alt = "";
    inner.appendChild(img);
  }
  inner.appendChild(el("p", "pop-kicker", "NOTICE"));
  inner.appendChild(el("h3", "pop-title", p.title || ""));
  if (p.body) inner.appendChild(richText("pop-text", p.body));
  const href = safeLink(p.linkUrl);
  if (href) {
    const a = el("a", "pop-link", p.linkText || "자세히 보기");
    a.href = href;
    if (!/^tel:/i.test(href) && !href.startsWith(location.origin)) { a.target = "_blank"; a.rel = "noopener"; }
    inner.appendChild(a);
  }
  card.appendChild(inner);
  return card;
}
