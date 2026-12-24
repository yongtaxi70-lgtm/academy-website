// 학원소식 페이지: 네이버 블로그 글 목록 (고칠 필요 없어요)
// 글 목록(blog-posts.json)은 GitHub 가 1시간마다 블로그에서 자동으로 가져와요. (.github/workflows/blog-posts.yml)
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
  const BLOG = String(A.blogLink || "https://blog.naver.com/et-english").replace(/\/+$/, "");
  // 방금 가져온 목록을 먼저 보고, 안 되면 홈페이지에 저장된 목록을 봐요
  const SOURCES = ["https://raw.githubusercontent.com/yongtaxi70-lgtm/academy-website/main/blog-posts.json", "blog-posts.json"];
  const LABELS = { "학원소식": "학원 이야기" };
  const PAGE = 10;
  let posts = [], cat = "", shown = PAGE;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function label(c) { return LABELS[c] || c || "기타"; }

  function thumb(p) {
    const box = el("span", "blog-thumb");
    const img = el("img");
    img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
    const logo = function () { img.onerror = null; img.className = "is-logo"; img.src = A.logo || "images/logo-green.png"; };
    img.onerror = logo;
    if (p.thumb) img.src = p.thumb; else logo();
    box.appendChild(img);
    return box;
  }

  function item(p) {
    const li = el("li");
    const a = el("a", "blog-item");
    a.href = BLOG + "/" + encodeURIComponent(p.id);
    a.target = "_blank"; a.rel = "noopener";
    const t = el("span", "blog-text");
    const meta = el("span", "blog-meta");
    meta.appendChild(el("span", "tag", label(p.category)));
    meta.appendChild(el("time", "", String(p.date).replace(/-/g, ".")));
    if (Date.now() - Date.parse(p.date + "T00:00:00+09:00") < 7 * 86400000) meta.appendChild(el("span", "news-new", "NEW"));
    t.appendChild(meta);
    t.appendChild(el("h3", "", p.title));
    if (p.excerpt) t.appendChild(el("p", "", p.excerpt));
    a.appendChild(t);
    a.appendChild(thumb(p));
    li.appendChild(a);
    return li;
  }

  function draw() {
    const cats = [];
    posts.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    if (cats.indexOf(cat) < 0) cat = "";
    const tabs = $("blog-tabs");
    tabs.innerHTML = "";
    [""].concat(cats).forEach(function (c) {
      const b = el("button", "tab" + (c === cat ? " active" : ""), c ? label(c) : "전체");
      b.type = "button";
      b.addEventListener("click", function () {
        history.replaceState(null, "", c ? "#" + encodeURIComponent(c) : location.pathname);
        cat = c; shown = PAGE; draw();
      });
      tabs.appendChild(b);
    });
    const list = posts.filter(function (p) { return !cat || p.category === cat; });
    const ul = $("blog-list");
    ul.innerHTML = "";
    list.slice(0, shown).forEach(function (p) { ul.appendChild(item(p)); });
    $("blog-more").hidden = list.length <= shown;
  }
  function fromHash() {
    try { cat = decodeURIComponent(location.hash.slice(1)); } catch (e) { cat = ""; }
    shown = PAGE;
  }

  async function load() {
    for (const url of SOURCES) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) continue;
        const data = await res.json();
        if (data.posts && data.posts.length) return data.posts;
      } catch (e) { /* 다음 주소로 */ }
    }
    return [];
  }

  $("blog-home").href = BLOG;
  $("blog-more").addEventListener("click", function () { shown += PAGE; draw(); });
  window.addEventListener("hashchange", function () { fromHash(); draw(); });
  load().then(function (list) {
    posts = list;
    $("blog-msg").hidden = !!list.length;
    if (!list.length) { $("blog-msg").textContent = "글을 불러오지 못했어요. 아래 네이버 블로그에서 바로 보실 수 있어요."; return; }
    fromHash(); draw();
  });
})();
