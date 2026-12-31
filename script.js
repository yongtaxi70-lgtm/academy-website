// 이 파일은 고칠 필요가 없어요. 글은 info.js 에서 바꾸세요.
(function () {
  const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
  const D = A.divisions || {};
  const page = document.body.dataset.page || "home";
  const divKey = document.body.dataset.division || "";

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null && text !== "") e.textContent = text;
    return e;
  }
  function link(href, text, cls) {
    const a = el("a", cls, text);
    a.href = href;
    return a;
  }

  // ---------------- 메뉴 ----------------
  const DIV_SUB = [["news", "학원소식"], ["programs", "교육프로그램"], ["system", "입학/관리 시스템"], ["consult", "상담/문의"]];
  const MENU = [
    { label: "학원소개", href: "about.html", key: "about",
      sub: [["greeting", "인사말"], ["aboutus", "ABOUT US"], ["history", "HISTORY"], ["space", "학원 둘러보기"], ["vision", "OUR VISION"], ["tuition", "교습비 안내"]] }
  ];
  ["elementary", "middle", "high"].forEach(function (k) {
    if (D[k]) MENU.push({ label: D[k].label, href: k + ".html", key: k, sub: DIV_SUB });
  });
  MENU.push({ label: "수업영상", href: "videos.html", key: "videos",
    sub: [["", "수업영상 보기"]] });
  MENU.push({ label: "합격후기", href: "stories.html", key: "stories",
    sub: [["", "합격 후기 보기"], ["write", "후기 쓰기"]] });
  MENU.push({ label: "학원소식", href: "news.html", key: "news",
    sub: [["", "전체 글"], ["학원소식", "학원 이야기"], ["교육정보", "교육정보"], ["명예의전당", "명예의전당"]] });
  MENU.push({ label: "Q&A", href: "faq.html", key: "faq",
    sub: [["faq", "자주 묻는 질문"], ["ask", "질문 남기기"]] });

  const current = page === "division" ? divKey : page;

  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    const bar = el("div", "wrap header-bar");
    const logo = link("index.html", "", "logo");
    if (A.logo) {
      const li = el("img"); li.src = A.logo; li.alt = A.name;
      logo.appendChild(li);
    } else {
      logo.appendChild(el("span", "", A.name));
      if (A.nameEn) logo.appendChild(el("small", "", A.nameEn));
    }
    bar.appendChild(logo);

    const nav = el("nav", "gnb");
    const top = el("ul", "gnb-top");
    const mega = el("div", "mega");
    const megaInner = el("div", "wrap mega-inner");
    megaInner.appendChild(el("div", "mega-spacer"));
    const cols = el("div", "mega-cols");
    MENU.forEach(function (m) {
      const li = el("li");
      const a = link(m.href, m.label);
      if (m.key === current) a.classList.add("active");
      li.appendChild(a);
      top.appendChild(li);

      const col = el("ul", "mega-col");
      m.sub.forEach(function (s) {
        const sli = el("li");
        sli.appendChild(link(m.href + (s[0] ? "#" + s[0] : ""), s[1]));
        col.appendChild(sli);
      });
      cols.appendChild(col);
    });
    megaInner.appendChild(cols);
    mega.appendChild(megaInner);
    nav.appendChild(top);
    bar.appendChild(nav);

    const burger = el("button", "burger");
    burger.type = "button";
    burger.setAttribute("aria-label", "메뉴 열기");
    burger.innerHTML = "<span></span><span></span><span></span>";
    burger.addEventListener("click", function () { header.classList.toggle("open"); });
    bar.appendChild(burger);

    header.appendChild(bar);
    header.appendChild(mega);

    // 모바일 메뉴
    const mobile = el("div", "mobile-menu");
    MENU.forEach(function (m) {
      const g = el("div", "mobile-group");
      g.appendChild(link(m.href, m.label, "mobile-top"));
      const subs = el("div", "mobile-subs");
      m.sub.forEach(function (s) { subs.appendChild(link(m.href + (s[0] ? "#" + s[0] : ""), s[1])); });
      g.appendChild(subs);
      mobile.appendChild(g);
    });
    header.appendChild(mobile);
    mobile.addEventListener("click", function (e) {
      if (e.target.tagName === "A") header.classList.remove("open");
    });
  }

  // ---------------- 바닥글 ----------------
  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.className = "site-footer";
    const w = el("div", "wrap footer-inner");
    const fl = el("div", "footer-logo", A.name);
    if (A.nameEn) fl.appendChild(el("small", "", A.nameEn));
    w.appendChild(fl);
    const info = el("p", "footer-info");
    [A.address, A.phone ? "TEL " + A.phone : "", A.hours].filter(Boolean).forEach(function (t, i) {
      if (i) info.appendChild(el("span", "sep", "|"));
      info.appendChild(el("span", "", t));
    });
    w.appendChild(info);
    if (A.regNo) w.appendChild(el("p", "footer-info footer-reg", A.regNo));
    const bottom = el("div", "footer-bottom");
    bottom.appendChild(el("p", "copy", "© " + new Date().getFullYear() + " " + (A.nameEn || A.name) + ". All rights reserved."));
    const SNS = [
      ["cafeLink", "sns-cafe", "네이버 카페", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M6 9h10v4.5A3.5 3.5 0 0 1 12.5 17h-3A3.5 3.5 0 0 1 6 13.5V9zm10 1h1.2a2 2 0 0 1 0 4H16v-1.3h1.2a.7.7 0 0 0 0-1.4H16V10zM8 6.5h1v1.5H8zm2.5-.5h1v2h-1zm2.5.5h1v1.5h-1z"/></svg>'],
      ["blogLink", "sns-blog", "네이버 블로그", '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="15.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="8.5" fill="#fff">blog</text></svg>'],
      ["instagramLink", "sns-insta", "인스타그램", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="15.9" cy="8.1" r="1" fill="#fff"/></svg>']
    ];
    const sns = el("div", "sns");
    SNS.forEach(function (s) {
      if (!A[s[0]]) return;
      const a = link(A[s[0]], "", "sns-icon " + s[1]);
      a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", s[2]); a.title = s[2];
      a.innerHTML = s[3];
      sns.appendChild(a);
    });
    if (sns.children.length) bottom.appendChild(sns);
    w.appendChild(bottom);
    footer.appendChild(w);
  }

  if (A.phone) {
    const call = link("tel:" + A.phone.replace(/[^0-9+]/g, ""), "", "float-call");
    call.innerHTML = "상담<br>문의";
    call.setAttribute("aria-label", "전화 상담");
    document.body.appendChild(call);
  }
  if (A.name && document.title.indexOf(A.name) === -1) document.title = (document.title ? document.title + " | " : "") + A.name;

  // ---------------- 공통 조각 ----------------
  const main = document.getElementById("page");

  // "CLASS VIDEO" → "Class / Video." 처럼 큰 영어 제목 만들기
  function enTitle(text) {
    const words = String(text || "").toLowerCase().split(/\s+/).filter(Boolean)
      .map(function (w) { return w === "us" ? "Us" : w.charAt(0).toUpperCase() + w.slice(1); });
    const t = el("p", "en-title");
    words.forEach(function (w, i) {
      if (i) t.appendChild(document.createElement("br"));
      t.appendChild(document.createTextNode(w + (i === words.length - 1 ? "." : "")));
    });
    return t;
  }
  function section(id, kicker, title, alt) {
    const s = el("section", "section" + (alt ? " " + alt : ""));
    if (id) s.id = id;
    const w = el("div", "wrap");
    const head = el("div", "section-head");
    if (kicker) head.appendChild(enTitle(kicker));
    if (title) head.appendChild(el("h2", "", title));
    w.appendChild(head);
    s.appendChild(w);
    main.appendChild(s);
    return w;
  }
  function cardGrid(parent, items, render) {
    const g = el("div", "cards");
    (items || []).forEach(function (it) { g.appendChild(render(it)); });
    parent.appendChild(g);
    return g;
  }
  function textCard(it) {
    const c = el("div", "card");
    if (it.target) c.appendChild(el("span", "tag", it.target));
    c.appendChild(el("h3", "", it.title || it.name));
    if (it.text) c.appendChild(el("p", "", it.text));
    return c;
  }
  function subHero(kicker, title, text, tabs) {
    const s = el("section", "sub-hero");
    const w = el("div", "wrap");
    if (kicker) w.appendChild(el("p", "kicker", kicker));
    w.appendChild(el("h1", "", title));
    if (text) w.appendChild(el("p", "sub-hero-text", text));
    s.appendChild(w);
    main.appendChild(s);
    if (tabs) {
      const t = el("nav", "sub-tabs");
      const tw = el("div", "wrap");
      tabs.forEach(function (x) { tw.appendChild(link("#" + x[0], x[1])); });
      t.appendChild(tw);
      main.appendChild(t);
    }
  }
  function contactBlock(w, extra) {
    const box = el("div", "contact");
    const left = el("div");
    if (extra) left.appendChild(el("p", "contact-lead", extra));
    const btns = el("div", "contact-btns");
    if (A.phone) btns.appendChild(link("tel:" + A.phone.replace(/[^0-9+]/g, ""), "☎ " + A.phone, "btn btn-primary btn-lg"));
    btns.appendChild(link("leveltest.html", "레벨테스트 신청 →", "btn btn-ghost btn-lg"));
    left.appendChild(btns);
    box.appendChild(left);
    const ul = el("ul", "contact-list");
    [["주소", A.address], ["운영 시간", A.hours]].forEach(function (r) {
      if (!r[1]) return;
      const li = el("li");
      li.appendChild(el("strong", "", r[0]));
      li.appendChild(el("span", "", r[1]));
      ul.appendChild(li);
    });
    const links = [["지도 보기", A.mapLink], ["카카오톡 상담", A.kakaoLink]].filter(function (l) { return l[1]; });
    if (links.length) {
      const li = el("li");
      li.appendChild(el("strong", "", "바로가기"));
      const sp = el("span");
      links.forEach(function (l) {
        const a = link(l[1], l[0], "pill");
        a.target = "_blank"; a.rel = "noopener";
        sp.appendChild(a);
      });
      li.appendChild(sp);
      ul.appendChild(li);
    }
    box.appendChild(ul);
    w.appendChild(box);
  }
  // 학원소식: info.js 에 적은 소식 + 관리자 페이지에서 올린 소식(news.js 가 불러와요)
  let newsBox = null, newsStatic = [], newsShown = 10;
  function newsList(w, items) {
    newsBox = el("div", "news-box");
    w.appendChild(newsBox);
    newsStatic = (items || []).map(function (n) { return { title: n.title, date: n.date, body: n.body || "" }; });
    drawNews(newsStatic);
  }
  function fmtDate(d) { return String(d || "").replace(/-/g, "."); }
  function isNew(d) {
    const t = Date.parse(String(d || "") + "T00:00:00+09:00");
    return t && Date.now() - t < 7 * 86400000;
  }
  function drawNews(list) {
    if (!newsBox) return;
    newsBox.innerHTML = "";
    const ul = el("ul", "notices");
    list.slice(0, newsShown).forEach(function (n) {
      const li = el("li", "news-item");
      const rich = !!(n.body || n.hasImage);
      const head = el(rich ? "button" : "div", "news-head");
      if (rich) { head.type = "button"; head.setAttribute("aria-expanded", "false"); }
      const t = el("span", "notice-title");
      if (isNew(n.date)) t.appendChild(el("span", "news-new", "NEW"));
      t.appendChild(document.createTextNode(n.title));
      head.appendChild(t);
      head.appendChild(el("time", "", fmtDate(n.date)));
      if (rich) head.appendChild(el("span", "news-arrow", "▾"));
      li.appendChild(head);
      if (rich) {
        const panel = el("div", "news-body");
        panel.hidden = true;
        if (n.body) panel.appendChild(el("p", "", n.body));
        let loaded = false;
        head.addEventListener("click", function () {
          const open = panel.hidden;
          panel.hidden = !open;
          li.classList.toggle("open", open);
          head.setAttribute("aria-expanded", String(open));
          if (open && n.hasImage && !loaded && n.loadImage) {
            loaded = true;
            const fig = el("figure", "news-image");
            panel.appendChild(fig);
            n.loadImage().then(function (src) {
              if (!src) { fig.remove(); return; }
              const img = el("img"); img.src = src; img.alt = n.title;
              fig.appendChild(img);
            }).catch(function () { fig.remove(); });
          }
        });
        li.appendChild(panel);
      }
      ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(el("li", "empty", "아직 소식이 없어요."));
    newsBox.appendChild(ul);
    if (list.length > newsShown) {
      const more = el("p", "section-more");
      const b = el("button", "btn btn-ghost", "소식 더 보기");
      b.type = "button";
      b.addEventListener("click", function () { newsShown += 10; drawNews(list); });
      more.appendChild(b);
      newsBox.appendChild(more);
    }
  }
  // news.js 가 관리자 페이지에서 올린 소식을 넘겨줘요 (최신 날짜가 위로)
  window.renderNews = function (items) {
    const all = (items || []).concat(newsStatic);
    all.sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")) || ((b.created || 0) - (a.created || 0)); });
    drawNews(all);
  };

  // ---------------- 첫 화면 청록 물결 (초록 ↔ 밝은 바탕 번갈아) ----------------
  function heroWaves(hero) {
    hero.classList.add("hero-wave");
    const cvs = [el("canvas", "wave wave-dark"), el("canvas", "wave wave-light")];
    cvs.forEach(function (c) { c.setAttribute("aria-hidden", "true"); hero.insertBefore(c, hero.firstChild); });
    function ribbon(x, W, H, phase, a1, a2, yc, col, alpha, n) {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        x.beginPath();
        for (let px = -20; px <= W + 20; px += 6) {
          const u = px / W, a = a1 + (a2 - a1) * t, ph = phase + t * 1.6;
          const y = yc + Math.sin(u * Math.PI * 1.8 + ph) * a * H + Math.sin(u * Math.PI * 3.1 + ph * 1.7) * 0.06 * H * (1 - t);
          if (px < 0) x.moveTo(px, y); else x.lineTo(px, y);
        }
        x.strokeStyle = "rgba(" + col + "," + (alpha * (0.4 + 0.6 * Math.sin(Math.PI * t))).toFixed(3) + ")";
        x.lineWidth = 0.7;
        x.stroke();
      }
    }
    function rainbow(x, W, H, mob, off, tw, wid) {
      const n = 110;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), a = 0.22 * (0.35 + 0.65 * Math.sin(Math.PI * t));
        let px = null, py = null;
        for (let s = 0; s <= 1.0001; s += 0.01) {
          const cx = mob ? W * (0.5 + 0.32 * Math.sin(s * Math.PI * 1.6 + off)) : W * (-0.06 + 1.12 * s);
          const cy = mob ? H * s : H * (0.55 + 0.28 * Math.sin(s * Math.PI * 1.8 + off));
          const w = wid * Math.sin(s * Math.PI * tw + off * 2 + t * 0.9) * (t - 0.5) * 2;
          const qx = cx + (mob ? w : 0), qy = cy + (mob ? 0 : w);
          if (px !== null) {
            x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy);
            x.strokeStyle = "hsla(" + ((220 + s * 300) % 360) + ",90%,50%," + a.toFixed(3) + ")";
            x.lineWidth = 0.8; x.stroke();
          }
          px = qx; py = qy;
        }
      }
    }
    function draw() {
      const W = hero.clientWidth, H = hero.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      cvs.forEach(function (c) { c.width = W * d; c.height = H * d; });
      // 초록 바탕: 청록 물결
      const xd = cvs[0].getContext("2d");
      xd.scale(d, d);
      ribbon(xd, W, H, 0.2, 0.10, 0.30, H * 0.52, "120,215,225", 0.45, 120);
      ribbon(xd, W, H, 2.4, 0.06, 0.22, H * 0.50, "120,215,225", 0.32, 100);
      // 밝은 바탕: 무지개 리본
      const xl = cvs[1].getContext("2d");
      xl.scale(d, d);
      const mob = W < 700;
      rainbow(xl, W, H, mob, 0, 3.2, mob ? 60 : 110);
      rainbow(xl, W, H, mob, 1.7, 2.6, mob ? 50 : 90);
    }
    draw();
    let lastW = hero.clientWidth;
    window.addEventListener("resize", function () { if (hero.clientWidth !== lastW) { lastW = hero.clientWidth; draw(); } });
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setInterval(function () { hero.classList.toggle("is-light"); }, 7000);
  }

  // ---------------- 페이지별 ----------------
  if (page === "home" && main) {
    const hero = el("section", "hero");
    const hw = el("div", "wrap hero-copy");
    if (A.heroImage) {
      const art = el("img", "hero-art");
      art.src = A.heroImage; art.alt = "";
      hw.appendChild(art);
    }
    const big = el("h1", "hero-en");
    big.setAttribute("aria-label", "Expert Team");
    // E T → Expert Team 으로 바뀌는 움직이는 글씨
    const et = el("span", "hero-en-big et-anim");
    et.setAttribute("aria-hidden", "true");
    [["et-l", "E"], ["et-x", "xpert"], ["et-sp", " "], ["et-l", "T"], ["et-x", "eam"]]
      .forEach(function (p) { et.appendChild(el("span", p[0], p[1])); });
    big.appendChild(et);
    big.appendChild(el("span", "hero-en-small", A.heroSmall || "WE CAN DO GREAT THINGS"));
    hw.appendChild(big);
    // [[ ]] 로 감싼 글자는 금색 강조
    function goldLine(cls, text) {
      const p = el("p", cls);
      String(text || "").split(/(\[\[[^\]]+\]\])/).forEach(function (part) {
        if (!part) return;
        const m = part.match(/^\[\[(.+)\]\]$/);
        if (m) p.appendChild(el("span", /^\d+$/.test(m[1]) ? "gold gold-num" : "gold", m[1]));
        else p.appendChild(document.createTextNode(part));
      });
      return p;
    }
    if (A.slogan) hw.appendChild(goldLine("hero-slogan", A.slogan));
    if (A.slogan2) hw.appendChild(goldLine("hero-slogan2", A.slogan2));
    if (A.slogan3) hw.appendChild(goldLine("hero-slogan3", A.slogan3));
    hero.appendChild(hw);
    main.appendChild(hero);
    heroWaves(hero);

    if (A.stats && A.stats.length) {
      const sb = el("section", "stats-bar");
      const sw = el("div", "wrap stats");
      A.stats.forEach(function (s) {
        const c = el("div", "stat");
        c.appendChild(el("strong", "", s.number));
        c.appendChild(el("span", "", s.label));
        sw.appendChild(c);
      });
      sb.appendChild(sw);
      main.appendChild(sb);
    }

    const dw = section("divisions", "PROGRAM", "학부 안내");
    const dg = el("div", "cards division-cards");
    ["elementary", "middle", "high"].forEach(function (k) {
      if (!D[k]) return;
      const a = link(k + ".html", "", "card division-card division-" + k);
      a.appendChild(el("span", "pie pie-" + k));
      a.appendChild(el("span", "division-en", D[k].en));
      a.appendChild(el("h3", "", D[k].label));
      a.appendChild(el("p", "", D[k].intro));
      a.appendChild(el("span", "more", "자세히 보기 →"));
      dg.appendChild(a);
    });
    dw.appendChild(dg);

    // 시험 결과: 관리자 페이지에서 올린 내용을 불러와요 (results.js). 올린 게 없으면 숨겨져요.
    const resW = section("results", "RESULTS", "시험 결과", "section-alt");
    resW.parentNode.hidden = true;
    resW.appendChild(el("div", "cards result-cards"));

    // 합격 후기: 관리자 페이지에서 공개한 후기를 불러와요 (stories-home.js). 공개한 게 없으면 숨겨져요.
    const stW = section("stories", "SUCCESS STORY", "합격 후기");
    stW.parentNode.hidden = true;
    stW.appendChild(el("div", "cards story-cards"));

    const hasReviews = A.reviews && A.reviews.length;
    if (hasReviews || A.reviewLink) {
      const rw = section("reviews", "REVIEW", "수강 후기", "section-dark");
      if (hasReviews) {
        const rg = cardGrid(rw, A.reviews.slice(0, A.reviewCount || 2), function (r) {
          const c = el("figure", "card review");
          c.appendChild(el("blockquote", "", r.text));
          c.appendChild(el("figcaption", "", "— " + (r.who || "")));
          return c;
        });
        rg.classList.add("review-cards");
      } else {
        rw.appendChild(el("p", "review-lead", "학부모님과 학생들이 남겨 주신 실제 방문 후기를 네이버 플레이스에서 확인해 보세요."));
      }
      const rl = A.reviewLink || A.mapLink;
      if (rl) {
        const more = el("p", "section-more");
        const b = link(rl, hasReviews ? "리뷰 더 보기 →" : "네이버 리뷰 보기 →", "btn btn-primary");
        b.target = "_blank"; b.rel = "noopener";
        more.appendChild(b);
        rw.appendChild(more);
      }
    }

    contactBlock(section("contact", "CONTACT", "상담 문의 · 오시는 길", "section-alt"), "전화 한 통이면 친절하게 안내해 드립니다.");
  }

  if (page === "about" && main) {
    subHero("ABOUT", "학원소개", A.intro, [["greeting", "인사말"], ["aboutus", "ABOUT US"], ["history", "HISTORY"], ["space", "학원 둘러보기"], ["vision", "OUR VISION"], ["tuition", "교습비 안내"]]);

    const g = A.greeting || {};
    const gw = section("greeting", "GREETING", "인사말");
    const gt = el("div", "greeting");
    (g.paragraphs || []).forEach(function (p) { gt.appendChild(el("p", "", p)); });
    if (g.signature) gt.appendChild(el("p", "signature", g.signature));
    gw.appendChild(gt);

    cardGrid(section("aboutus", "ABOUT US", A.name + "은", "section-alt"), A.aboutUs, textCard);

    const hw2 = section("history", "HISTORY", "걸어온 길");
    const tl = el("ol", "timeline");
    (A.history || []).forEach(function (h) {
      const li = el("li");
      li.appendChild(el("strong", "", h.year));
      li.appendChild(el("span", "", h.text));
      tl.appendChild(li);
    });
    hw2.appendChild(tl);

    // 학원 둘러보기 (현재 학원 사진)
    if (A.space && A.space.length) {
      const sw2 = section("space", "OUR SPACE", "학원 둘러보기", "section-alt");
      const sg = el("div", "space-grid");
      A.space.forEach(function (p) {
        const f = el("figure", "space-item");
        const im = el("img"); im.src = p.photo; im.alt = p.caption || ""; im.loading = "lazy";
        f.appendChild(im);
        if (p.caption) f.appendChild(el("figcaption", "", p.caption));
        sg.appendChild(f);
      });
      sw2.appendChild(sg);
    }
    // 연혁 옆 예전 학원 사진 (info.js historyPhotos)
    if (A.historyPhotos && A.historyPhotos.length) {
      const ph = el("div", "history-photos");
      A.historyPhotos.forEach(function (src) {
        const im = el("img"); im.src = src; im.alt = "예전 이티영어학원 모습"; im.loading = "lazy";
        ph.appendChild(im);
      });
      if (A.historyCaption) ph.appendChild(el("p", "history-caption", A.historyCaption));
      hw2.querySelector(".section-head").appendChild(ph);
    }

    cardGrid(section("vision", "OUR VISION", "우리가 꿈꾸는 교육", "section-dark"), A.vision, textCard);

    // 교습비 게시표
    const T = A.tuition;
    if (T && T.groups) {
      const tw = section("tuition", "TUITION", "교습비 안내", "section-alt");
      if (T.date) tw.appendChild(el("p", "tuition-date", T.date));
      const box = el("div", "tuition-box");
      const tb = el("table", "tuition");
      const thead = el("thead");
      const h1 = el("tr"), h2 = el("tr");
      [["교습과정", 2], ["교습과목", 2], ["정원", 2, "(반당)"], ["월 교습시간", 2, "(분)"], ["월 교습비", 2, "(원)"], ["교습기간", 2]].forEach(function (c) {
        const th = el("th", "", c[0]); th.rowSpan = c[1];
        if (c[2]) th.appendChild(el("small", "", c[2]));
        h1.appendChild(th);
      });
      const ex = el("th", "", "기타경비"); ex.colSpan = 2; h1.appendChild(ex);
      h2.appendChild(el("th", "", "구분"));
      const am = el("th", "", "금액"); am.appendChild(el("small", "", "(원)")); h2.appendChild(am);
      thead.appendChild(h1); thead.appendChild(h2); tb.appendChild(thead);
      const total = T.groups.reduce(function (n, g) { return n + g.rows.length; }, 0);
      let first = true;
      const body = el("tbody");
      T.groups.forEach(function (g, gi) {
        g.rows.forEach(function (r, i) {
          const tr = el("tr");
          if (gi > 0 && i === 0) tr.className = "group-start";
          if (i === 0) { const c = el("th", "course", g.course); c.rowSpan = g.rows.length; c.scope = "rowgroup"; tr.appendChild(c); }
          tr.appendChild(el("td", "subject", r.subject));
          if (first) { const c = el("td", "center", T.capacity); c.rowSpan = total; tr.appendChild(c); first = false; }
          tr.appendChild(el("td", "num", r.minutes));
          tr.appendChild(el("td", "num fee", r.fee));
          if (i === 0) {
            const p = el("td", "center", g.period || "-"); p.rowSpan = g.rows.length; tr.appendChild(p);
            const x = el("td", "center", g.extra || "-"); x.rowSpan = g.rows.length; tr.appendChild(x);
          }
          tr.appendChild(el("td", "num", r.total));
          body.appendChild(tr);
        });
      });
      tb.appendChild(body);
      box.appendChild(tb);
      tw.appendChild(box);
      // 휴대폰에서는 표 대신 과목별 카드로 보여요
      const cards = el("div", "tuition-cards");
      T.groups.forEach(function (g) {
        g.rows.forEach(function (r) {
          const c = el("div", "tuition-card");
          const h = el("div", "tc-head");
          h.appendChild(el("span", "tag", g.course));
          h.appendChild(el("strong", "", r.subject));
          c.appendChild(h);
          const dl = el("dl");
          [["월 교습비", r.fee + "원"], ["월 교습시간", r.minutes + "분"], ["교습기간", g.period || "-"], ["정원(반당)", T.capacity], ["기타경비", g.extra || "-"], ["금액", /\d$/.test(r.total) ? r.total + "원" : r.total.replace(" ", "원 ")]].forEach(function (p, i) {
            const d = el("div", i === 0 ? "tc-fee" : "");
            d.appendChild(el("dt", "", p[0])); d.appendChild(el("dd", "", p[1]));
            dl.appendChild(d);
          });
          c.appendChild(dl);
          cards.appendChild(c);
        });
      });
      tw.appendChild(cards);
      if (T.law) tw.appendChild(el("p", "tuition-law", T.law));
      if (T.operator) tw.appendChild(el("p", "tuition-law", T.operator));
    }
  }

  if (page === "division" && main) {
    const d = D[divKey] || {};
    subHero(d.en || "", d.label || "", d.intro, DIV_SUB);

    newsList(section("news", "NEWS", "학원소식"), d.news);
    const pw = section("programs", "PROGRAM", "교육프로그램", "section-alt");
    // 시간표 / 반 구성 표 (info.js 의 schedule)
    if (d.schedule && d.schedule.rows) {
      const box = el("div", "schedule");
      if (d.schedule.title) box.appendChild(el("h3", "schedule-title", d.schedule.title));
      const wrap = el("div", "schedule-scroll");
      const t = el("table", "schedule-table");
      const thead = el("thead"), hr = el("tr");
      (d.schedule.head || []).forEach(function (h) { hr.appendChild(el("th", "", h)); });
      thead.appendChild(hr); t.appendChild(thead);
      const tb = el("tbody");
      d.schedule.rows.forEach(function (r) {
        const tr = el("tr");
        r.forEach(function (c, i) { tr.appendChild(el(i ? "td" : "th", "", c)); });
        tb.appendChild(tr);
      });
      t.appendChild(tb); wrap.appendChild(t); box.appendChild(wrap);
      if (d.schedule.note) box.appendChild(el("p", "schedule-note", d.schedule.note));
      pw.appendChild(box);
    }
    cardGrid(pw, d.programs, textCard);

    const sw2 = section("system", "SYSTEM", "입학 / 관리 시스템");
    const steps = el("ol", "steps");
    (d.system || []).forEach(function (s, i) {
      const li = el("li", "step");
      li.appendChild(el("span", "step-no", String(i + 1).padStart(2, "0")));
      li.appendChild(el("h3", "", s.title));
      li.appendChild(el("p", "", s.text));
      steps.appendChild(li);
    });
    sw2.appendChild(steps);

    contactBlock(section("consult", "CONTACT", "상담 / 문의", "section-dark"), d.consult);
  }

  // ---------------- 수업 영상 그리기 (members.js 가 사용) ----------------
  function youtubeId(url) {
    if (!url) return null;
    const m = String(url).trim().match(
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return m ? m[1] : null;
  }

  function videoCard(v) {
    const card = el("article", "video");
    const id = youtubeId(v.link);
    const frame = el(id ? "button" : "a", "video-frame");
    if (id) {
      frame.type = "button";
      frame.setAttribute("aria-label", (v.title || "영상") + " 재생");
      const img = el("img");
      img.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
      img.alt = ""; img.loading = "lazy";
      img.onerror = function () { img.remove(); };
      frame.appendChild(img);
      frame.appendChild(el("span", "play", "▶"));
      frame.addEventListener("click", function () {
        const ifr = document.createElement("iframe");
        ifr.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
        ifr.title = v.title || "수업 영상";
        ifr.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        ifr.allowFullscreen = true;
        const wrap = el("div", "video-frame");
        wrap.appendChild(ifr);
        frame.replaceWith(wrap);
      }, { once: true });
    } else if (/^https?:\/\//i.test(v.link || "")) {
      frame.href = v.link; frame.target = "_blank"; frame.rel = "noopener";
      frame.classList.add("video-link");
      const cafe = /cafe\.naver\.com/i.test(v.link);
      if (cafe) frame.classList.add("cafe-link");
      frame.appendChild(el("span", "play", cafe ? "N" : "▶"));
      frame.appendChild(el("span", "video-link-text", cafe ? "네이버 카페에서 보기 ↗" : "영상 보러 가기 ↗"));
      frame.setAttribute("aria-label", (v.title || "수업 영상") + " - 새 창으로 열기");
    }
    card.appendChild(frame);
    const body = el("div", "video-body");
    if (v.teacher) body.appendChild(el("span", "tag", v.teacher));
    body.appendChild(el("h3", "", v.title || "수업 영상"));
    if (v.note) body.appendChild(el("p", "", v.note));
    card.appendChild(body);
    return card;
  }

  // 첫 화면 시험 결과: 시험 제목 카드 (누르면 성적표 이미지 페이지로). 최근 3개만 보여요.
  window.renderResults = function (results) {
    const sec = document.getElementById("results");
    const grid = sec && sec.querySelector(".result-cards");
    if (!grid) return;
    const list = (results || []).filter(function (r) { return r && r.title && r.id; });
    grid.innerHTML = "";
    if (!list.length) { sec.hidden = true; return; }
    list.slice(0, 3).forEach(function (r) {
      grid.appendChild(resultCard(r));
    });
    const old = sec.querySelector(".section-more");
    if (old) old.remove();
    const more = el("p", "section-more");
    more.appendChild(link("results.html", "전체 시험 결과 보기 →", "btn btn-ghost"));
    grid.parentNode.appendChild(more);
    sec.hidden = false;
  };
  function resultCard(r) {
    const c = link("results.html?id=" + encodeURIComponent(r.id), "", "card result-card");
    if (r.date) c.appendChild(el("span", "tag", r.date));
    c.appendChild(el("h3", "", r.title));
    if (r.note) c.appendChild(el("p", "result-note", r.note));
    c.appendChild(el("span", "more", "성적표 " + (r.imageCount || 0) + "장 보기 →"));
    return c;
  }
  window.resultCard = resultCard;

  // 합격 후기 카드 (첫 화면과 합격 후기 페이지에서 함께 써요)
  window.storyCard = function (s, short) {
    const c = short ? link("stories.html#s-" + s.id, "", "card story-card is-short") : el("article", "card story-card");
    if (!short) c.id = "s-" + s.id;
    c.appendChild(el("span", "tag", [s.year ? s.year + "학년도" : "", s.type === "그 외" ? "" : s.type].filter(Boolean).join(" · ")));
    c.appendChild(el("h3", "", s.school + " 합격"));
    c.appendChild(el("p", "story-body", s.body));
    c.appendChild(el("p", "story-by", s.name + (s.who === "학부모" ? " 학부모님" : " 학생")));
    return c;
  };
  window.renderStories = function (list) {
    const sec = document.getElementById("stories");
    const grid = sec && sec.querySelector(".story-cards");
    if (!grid || !list.length) return;
    list.slice(0, 3).forEach(function (s) { grid.appendChild(window.storyCard(s, true)); });
    const more = el("p", "section-more");
    more.appendChild(link("stories.html", "합격 후기 모두 보기 →", "btn btn-ghost"));
    grid.parentNode.appendChild(more);
    sec.hidden = false;
  };

  window.renderVideos = function (videos) {
    const list = document.getElementById("video-list");
    const tabs = document.getElementById("video-tabs");
    if (!list || !tabs) return;
    const valid = (videos || []).filter(function (v) { return v && v.link; });
    const teachers = [];
    valid.forEach(function (v) {
      const t = v.teacher || "기타";
      if (teachers.indexOf(t) < 0) teachers.push(t);
    });
    teachers.sort(function (a, b) { return a.localeCompare(b, "ko"); });

    function show(teacher) {
      list.innerHTML = "";
      const items = valid.filter(function (v) { return !teacher || (v.teacher || "기타") === teacher; });
      if (!items.length) list.appendChild(el("p", "empty", "곧 선생님별 수업 영상 링크가 올라올 예정이에요."));
      items.forEach(function (v) { list.appendChild(videoCard(v)); });
      tabs.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("active", b.dataset.teacher === teacher);
      });
    }
    tabs.innerHTML = "";
    [""].concat(teachers).forEach(function (t) {
      const b = el("button", "tab", t || "전체");
      b.type = "button";
      b.dataset.teacher = t;
      b.addEventListener("click", function () { show(t); });
      tabs.appendChild(b);
    });
    tabs.hidden = teachers.length < 2;
    show("");
  };
  window.youtubeId = youtubeId;
})();
