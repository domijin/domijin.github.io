(() => {
  const RIGHTS = { public_domain: "公有领域", cc_by: "CC BY", cc_by_sa: "CC BY-SA", official_embed: "官方发布", unverified: "权利未核验" };
  const $ = (id) => document.getElementById(id);
  const filters = ["q", "country", "decade", "category", "subtitle", "rights"].map($);
  const dialog = $("player");
  let films = [];
  let transcripts = {};
  let subtitleBlob = null;

  const clearPlayer = () => {
    $("player-body").replaceChildren();
    if (subtitleBlob) URL.revokeObjectURL(subtitleBlob);
    subtitleBlob = null;
  };

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  };
  const link = (href, text) =>
    /^https?:\/\//.test(href || "") ? el("a", { href, target: "_blank", rel: "noopener", textContent: text }) : null;
  const duration = (sec) => sec ? `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.round(sec) % 60).padStart(2, "0")}` : "--:--";
  const rightsBadge = (film) =>
    el("span", { className: `rights ${film.rights_status}`, textContent: RIGHTS[film.rights_status] || film.rights_status });

  function card(film) {
    const img = el("img", { loading: "lazy", src: film.thumb_url, alt: "" });
    const button = el("button", { type: "button", className: "card" },
      el("span", { className: "thumb" }, img, el("span", { className: "duration", textContent: duration(film.duration_sec) })),
      el("span", { className: "card-body" },
        el("span", { className: "card-title", textContent: film.title }),
        el("span", { className: "meta", textContent: [film.year || "年代未知", film.country, film.category].filter(Boolean).join(" · ") }),
        rightsBadge(film)));
    button.addEventListener("click", () => { location.hash = film.id; });
    return button;
  }

  function open(film) {
    $("player-title").textContent = `${film.title}（${film.year || "年代未知"}）`;
    const body = $("player-body");
    clearPlayer();
    if (film.video_url) {
      const video = el("video", { controls: true, playsInline: true, preload: "metadata", poster: film.thumb_url });
      video.src = film.video_url;
      // Videos are served without CORS headers, so load the subtitle file separately and attach it as a blob.
      if (film.subtitle_url) {
        fetch(film.subtitle_url).then((r) => r.ok ? r.blob() : null).then((blob) => {
          if (!blob || !video.isConnected) return;
          subtitleBlob = URL.createObjectURL(new Blob([blob], { type: "text/vtt" }));
          video.append(el("track", { kind: "subtitles", srclang: "zh", label: "中文字幕", default: true, src: subtitleBlob }));
        }).catch(() => {});
      }
      body.append(video);
    } else {
      body.append(el("p", {}, "本片没有可直接播放的文件，请前往来源页面观看：", link(film.source_page || film.film_url, "打开来源页面 ↗")));
    }
    body.append(el("p", { className: "meta", textContent: [film.country, film.category, duration(film.duration_sec)].filter(Boolean).join(" · ") }), rightsBadge(film));
    if (film.title_en) body.append(el("p", { lang: "en", textContent: film.title_en }));
    if (film.description) body.append(el("p", { textContent: film.description }));
    if (film.famous_quotes?.length) body.append(el("p", { textContent: `经典台词：${film.famous_quotes.join(" · ")}` }));
    body.append(
      el("p", { className: "meta", textContent: `授权说明：${film.license || "—"}` }),
      el("p", { className: "meta", textContent: `机构/署名：${film.attribution || "—"}` }),
      el("p", {}, link(film.film_url, "原站详情页 ↗"), " ", link(film.source_page, "原始来源 ↗")));
    if (transcripts[film.id]) {
      body.append(el("details", {}, el("summary", { textContent: "中文字幕文稿" }), el("div", { className: "transcript", textContent: transcripts[film.id] })));
    }
    if (!dialog.open) dialog.showModal();
  }

  function render() {
    const [q, country, decade, category, subtitle, rights] = filters.map((f) => f.value.trim());
    const needle = q.toLowerCase();
    const shown = films.filter((f) =>
      (!country || f.country === country) && (!decade || f.decade === decade) &&
      (!category || f.category === category) && (!rights || f.rights_status === rights) &&
      (!subtitle || (subtitle === "file" ? f.has_vtt_subtitle : f.has_burned_subtitles)) &&
      (!needle || [f.title, f.title_en, f.description, f.description_en, f.attribution, f.category, ...(f.famous_quotes || []), transcripts[f.id]]
        .join(" ").toLowerCase().includes(needle)));
    $("stats").textContent = shown.length ? `显示 ${shown.length} / ${films.length} 部` : "没有符合条件的影片。";
    $("grid").replaceChildren(...shown.map(card));
  }

  function route() {
    const film = films.find((f) => f.id === decodeURIComponent(location.hash.slice(1)));
    if (film) open(film);
    else if (dialog.open) dialog.close();
  }

  $("close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    clearPlayer();
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  $("controls").addEventListener("submit", (e) => e.preventDefault());
  filters.forEach((f) => f.addEventListener("input", render));
  window.addEventListener("hashchange", route);

  const load = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  load("films.json").then((data) => {
    films = data.films;
    for (const [id, key] of [["country", "country"], ["decade", "decade"], ["category", "category"], ["rights", "rights_status"]]) {
      [...new Set(films.map((f) => f[key]).filter(Boolean))].sort().forEach((v) =>
        $(id).append(new Option(id === "rights" ? RIGHTS[v] || v : v, v)));
    }
    render();
    route();
    return load("transcripts.json").then((t) => { transcripts = t; if (filters[0].value) render(); });
  }).catch(() => { if (!films.length) $("stats").textContent = "目录载入失败，请刷新重试。"; });
})();
