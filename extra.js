/* Visuels interactifs supplémentaires pour le livre « Développement mobile ».
   S'insèrent dans le moteur du livre via window.__EXTRA_VIS (même signature que ses visuels DOM). */
(function () {
  const KW = /\b(import|void|class|extends|implements|return|const|final|var|late|required|this|super|if|else|switch|case|default|for|in|while|do|break|continue|try|catch|on|finally|throw|async|await|new|null|true|false|get|set|is|as|dynamic|int|double|num|bool|String|List|Map|Widget|BuildContext|State|override)\b/g;
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function hl(src) {
    // tokens : commentaires, chaînes, annotations, nombres, mots-clés, Classes
    let out = "", i = 0;
    const re = /(\/\/[^\n]*|#[^\n]*)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(@\w+)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\uE000\d+\uE001)/g;
    let m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(i, m.index));
      if (m[1]) out += `<span class="xc-com">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="xc-str">${esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="xc-ann">${esc(m[3])}</span>`;
      else if (m[4]) out += `<span class="xc-num">${m[4]}</span>`;
      else if (m[5]) {
        const w = m[5];
        if (KW.test(w)) out += `<span class="xc-kw">${w}</span>`;
        else if (/^[A-Z]/.test(w)) out += `<span class="xc-cls">${w}</span>`;
        else out += w;
        KW.lastIndex = 0;
      } else if (m[6]) out += m[6];
      i = re.lastIndex;
    }
    return out + esc(src.slice(i));
  }
  function mk(t, cls) {
    t.classList.add("dom-visual");
    const w = document.createElement("div");
    w.className = "xv " + (cls || "");
    t.appendChild(w);
    return { wrap: w, api: { dispose: () => { t.innerHTML = ""; t.classList.remove("dom-visual"); }, resize: () => {} } };
  }
  function head(w, title, sub) {
    w.insertAdjacentHTML("beforeend", `<div class="xv-title">${title || ""}</div>${sub ? `<div class="xv-sub">${sub}</div>` : ""}`);
  }
  const norm = (s) => String(s).replace(/\s+/g, "").replace(/[‘’]/g, "'").toLowerCase();

  /* ---------- 1. Lecture de code annotée ---------- */
  function code(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-code");
    head(wrap, d.title, d.sub || "Cliquez sur une ligne marquée ● pour l'explication.");
    const lines = d.code.replace(/\n$/, "").split("\n");
    const notes = d.notes || {};
    const pre = document.createElement("div");
    pre.className = "xc-pre";
    pre.innerHTML = lines.map((l, k) => {
      const n = k + 1, has = notes[n];
      return `<div class="xc-line${has ? " has" : ""}" data-n="${n}"><span class="xc-ln">${has ? "●" : n}</span><span class="xc-src">${hl(l) || " "}</span></div>`;
    }).join("");
    wrap.appendChild(pre);
    pre.querySelectorAll(".xc-line.has").forEach((el) => el.addEventListener("click", () => {
      pre.querySelectorAll(".xc-line.on").forEach((x) => x.classList.remove("on"));
      el.classList.add("on");
      onInfo(`Ligne ${el.dataset.n}. `, notes[el.dataset.n]);
    }));
    if (d.terminal) wrap.insertAdjacentHTML("beforeend", `<div class="xc-term">${esc(d.terminal)}</div>`);
    onInfo(d.infoTitle || "Lecture guidée. ", d.info || "Cliquez sur les lignes marquées pour comprendre chaque instruction.");
    return api;
  }

  /* ---------- 2. Code à compléter ---------- */
  function codeFill(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-fill");
    head(wrap, d.title || "Complétez le code", d.intro);
    const blanks = [];
    const src = d.code.replace(/\{\{(.+?)\}\}/g, (_, a) => { blanks.push(a.split("|")); return "\uE000" + (blanks.length - 1) + "\uE001"; });
    let html = hl(src);
    html = html.replace(/\uE000(\d+)\uE001/g, (_, k) => {
      const w = Math.max(...blanks[k].map((x) => x.length)) + 1;
      return `<input class="xf-in" data-k="${k}" spellcheck="false" autocomplete="off" style="width:${Math.min(w, 40)}ch">`;
    });
    const pre = document.createElement("div");
    pre.className = "xc-pre xc-fill";
    pre.innerHTML = html.split("\n").map((l) => `<div class="xc-line"><span class="xc-src">${l || " "}</span></div>`).join("");
    wrap.appendChild(pre);
    const bar = document.createElement("div");
    bar.className = "xf-bar";
    bar.innerHTML = `<button class="xf-btn xf-check">Vérifier</button><button class="xf-btn ghost xf-hint">Indice</button><button class="xf-btn ghost xf-sol">Solution</button><span class="xf-score"></span>`;
    wrap.appendChild(bar);
    const ins = [...pre.querySelectorAll(".xf-in")];
    const score = bar.querySelector(".xf-score");
    bar.querySelector(".xf-check").onclick = () => {
      let ok = 0;
      ins.forEach((el) => {
        const good = blanks[el.dataset.k].some((a) => norm(a) === norm(el.value));
        el.classList.toggle("good", good); el.classList.toggle("bad", !good); if (good) ok++;
      });
      score.textContent = `${ok} / ${ins.length}`;
      onInfo(ok === ins.length ? "Bien joué ! " : "Pas tout à fait. ", ok === ins.length ? (d.explain || "Tout est correct.") : "Les cases en rouge sont à revoir. Essayez l'indice si besoin.");
    };
    bar.querySelector(".xf-hint").onclick = () => onInfo("Indice. ", d.hint || "Relisez la page de gauche.");
    bar.querySelector(".xf-sol").onclick = () => {
      ins.forEach((el) => { el.value = blanks[el.dataset.k][0]; el.classList.add("good"); el.classList.remove("bad"); });
      score.textContent = "solution";
      onInfo("Solution. ", d.explain || "");
    };
    onInfo("Exercice de code. ", "Tapez dans chaque case la partie manquante, puis cliquez sur Vérifier. Les espaces ne comptent pas.");
    return api;
  }

  /* ---------- 3. Que va afficher ce code ? ---------- */
  function predict(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-pred");
    head(wrap, d.title || "Que va afficher ce code ?", d.sub);
    wrap.insertAdjacentHTML("beforeend", `<div class="xc-pre">${d.code.replace(/\n$/, "").split("\n").map((l) => `<div class="xc-line"><span class="xc-src">${hl(l) || " "}</span></div>`).join("")}</div>`);
    wrap.insertAdjacentHTML("beforeend", `<div class="xp-q">${d.q}</div>`);
    const box = document.createElement("div"); box.className = "xp-opts";
    d.options.forEach((o, k) => {
      const b = document.createElement("button"); b.className = "xp-opt"; b.innerHTML = `<code>${esc(o)}</code>`;
      b.onclick = () => {
        box.querySelectorAll(".xp-opt").forEach((x, j) => { x.classList.toggle("good", j === d.correct); x.classList.toggle("bad", j === k && k !== d.correct); });
        onInfo(k === d.correct ? "Exact ! " : "Non. ", d.explain);
      };
      box.appendChild(b);
    });
    wrap.appendChild(box);
    onInfo("Réfléchissez avant de cliquer. ", "Exécutez le code dans votre tête, ligne par ligne.");
    return api;
  }

  /* ---------- 4. Classer (cliquer un élément puis une zone) ---------- */
  function sort(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-sort");
    head(wrap, d.title, d.sub || "Cliquez un élément, puis la colonne où il va.");
    const pool = document.createElement("div"); pool.className = "xs-pool";
    const zones = document.createElement("div"); zones.className = "xs-zones"; zones.style.gridTemplateColumns = `repeat(${d.zones.length},1fr)`;
    let sel = null;
    const items = d.items.map((it, k) => {
      const c = document.createElement("button"); c.className = "chip"; c.textContent = it.t; c.dataset.z = it.z;
      c.onclick = (e) => { e.stopPropagation(); pool.parentNode.querySelectorAll(".chip.sel").forEach((x) => x.classList.remove("sel")); sel = sel === c ? null : c; if (sel) c.classList.add("sel"); };
      pool.appendChild(c); return c;
    });
    d.zones.forEach((z, k) => {
      const el = document.createElement("div"); el.className = "xs-zone"; el.innerHTML = `<div class="xs-zh">${z}</div><div class="xs-zb"></div>`;
      el.onclick = () => {
        if (!sel) return;
        el.querySelector(".xs-zb").appendChild(sel); sel.classList.remove("sel");
        const good = String(sel.dataset.z) === String(k); sel.classList.toggle("good", good); sel.classList.toggle("bad", !good);
        const it = d.items.find((x) => x.t === sel.textContent);
        onInfo(good ? "Bien classé. " : "À revoir. ", it && it.why ? it.why : "");
        sel = null;
        const placed = items.filter((x) => x.parentNode !== pool), good2 = placed.filter((x) => x.classList.contains("good")).length;
        cnt.textContent = `${good2} / ${items.length} bien classés`;
      };
      zones.appendChild(el);
    });
    wrap.appendChild(pool); wrap.appendChild(zones);
    const cnt = document.createElement("div"); cnt.className = "xv-sub"; cnt.textContent = `0 / ${items.length} bien classés`; wrap.appendChild(cnt);
    onInfo("Exercice de classement. ", d.info || "");
    return api;
  }

  /* ---------- 5. Associer (menus déroulants) ---------- */
  function match(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-match");
    head(wrap, d.title, d.sub || "Choisissez la bonne correspondance pour chaque ligne.");
    const rights = d.pairs.map((p) => p[1]).slice().sort();
    const tbl = document.createElement("div"); tbl.className = "xm-tbl";
    d.pairs.forEach((p, k) => {
      const row = document.createElement("div"); row.className = "xm-row";
      row.innerHTML = `<div class="xm-l"><code>${esc(p[0])}</code></div><select class="xm-s"><option value="">— choisir —</option>${rights.map((r) => `<option>${esc(r)}</option>`).join("")}</select>`;
      tbl.appendChild(row);
    });
    wrap.appendChild(tbl);
    const b = document.createElement("button"); b.className = "xf-btn"; b.textContent = "Vérifier"; wrap.appendChild(b);
    b.onclick = () => {
      let ok = 0;
      tbl.querySelectorAll(".xm-row").forEach((r, k) => { const s = r.querySelector("select"); const g = s.value === d.pairs[k][1]; s.classList.toggle("good", g); s.classList.toggle("bad", !g); ok += g; });
      onInfo(`${ok} / ${d.pairs.length} correct${ok > 1 ? "s" : ""}. `, ok === d.pairs.length ? (d.explain || "Parfait.") : "Corrigez les lignes en rouge.");
    };
    onInfo("Associer. ", d.info || "");
    return api;
  }

  /* ---------- 6. Tableau comparatif cliquable ---------- */
  function compare(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-cmp");
    head(wrap, d.title, d.sub || "Cliquez sur une ligne pour la commenter.");
    const tb = document.createElement("table"); tb.className = "xt";
    tb.innerHTML = `<tr>${d.cols.map((c) => `<th>${c}</th>`).join("")}</tr>` + d.rows.map((r, k) => `<tr data-k="${k}">${r.slice(0, d.cols.length).map((c, j) => `<td>${j === 0 ? `<b>${c}</b>` : c}</td>`).join("")}</tr>`).join("");
    wrap.appendChild(tb);
    tb.querySelectorAll("tr[data-k]").forEach((tr) => tr.addEventListener("click", () => {
      tb.querySelectorAll("tr.on").forEach((x) => x.classList.remove("on")); tr.classList.add("on");
      const r = d.rows[tr.dataset.k]; onInfo(r[0] + ". ", r[d.cols.length] || "");
    }));
    onInfo(d.infoTitle || "Comparer. ", d.info || "");
    return api;
  }

  /* ---------- 7. Arbre (widgets, dossiers) ---------- */
  function tree(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-tree");
    head(wrap, d.title, d.sub || "Cliquez sur un nœud. Le bouton ▶ révèle l'arbre niveau par niveau.");
    let depthMax = 0;
    function build(n, dep) {
      depthMax = Math.max(depthMax, dep);
      const li = document.createElement("li"); li.dataset.dep = dep;
      const b = document.createElement("button"); b.className = "xtr-n" + (n.k ? " k-" + n.k : ""); b.innerHTML = n.t;
      b.onclick = () => { wrap.querySelectorAll(".xtr-n.on").forEach((x) => x.classList.remove("on")); b.classList.add("on"); onInfo(n.t.replace(/<[^>]+>/g, "") + ". ", n.d || ""); };
      li.appendChild(b);
      if (n.c && n.c.length) { const ul = document.createElement("ul"); n.c.forEach((c) => ul.appendChild(build(c, dep + 1))); li.appendChild(ul); }
      return li;
    }
    const ul = document.createElement("ul"); ul.className = "xtr"; ul.appendChild(build(d.root, 0)); wrap.appendChild(ul);
    let shown = d.reveal ? 0 : depthMax;
    const apply = () => ul.querySelectorAll("li").forEach((li) => li.style.display = +li.dataset.dep <= shown ? "" : "none");
    apply();
    if (d.reveal) {
      const bar = document.createElement("div"); bar.className = "xf-bar";
      bar.innerHTML = `<button class="xf-btn ghost">◀</button><button class="xf-btn">▶ niveau suivant</button><span class="xf-score"></span>`;
      const [p, n] = bar.querySelectorAll("button"), sc = bar.querySelector("span");
      const upd = () => { apply(); sc.textContent = `niveau ${shown} / ${depthMax}`; };
      p.onclick = () => { shown = Math.max(0, shown - 1); upd(); }; n.onclick = () => { shown = Math.min(depthMax, shown + 1); upd(); };
      wrap.appendChild(bar); upd();
    }
    onInfo(d.infoTitle || "Arbre. ", d.info || "");
    return api;
  }

  /* ---------- 8. Simulateurs Flutter ---------- */
  const phone = (inner, title, extra) => `<div class="xph"><div class="xph-bar">${title || "MiniShop"}${extra || ""}</div><div class="xph-body">${inner}</div></div>`;

  const DEMOS = {
    hotreload(w, d, onInfo) {
      const prods = [["Casque audio", "Audio", "59.90"], ["Clavier sans fil", "Informatique", "34.50"], ["Lampe de bureau", "Maison", "22.00"]];
      let fav = [false, false, false], color = "#0f8b8d";
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = phone(prods.map((p, k) => `<div class="xph-card"><div class="xph-thumb">◼</div><div class="xph-col"><b>${p[0]}</b><span class="mut">${p[1]}</span><span style="color:${color};font-weight:700">${p[2]} DT</span></div><button class="xph-heart ${fav[k] ? "on" : ""}" data-k="${k}">${fav[k] ? "♥" : "♡"}</button></div>`).join(""), "MiniShop");
        ctr.querySelectorAll(".xph-heart").forEach((b) => b.onclick = () => { fav[+b.dataset.k] = !fav[+b.dataset.k]; draw(); onInfo("setState(). ", "isFavorite s'inverse : c'est l'état du FavoriteButton."); });
      };
      draw();
      const bar = document.createElement("div"); bar.className = "xf-bar";
      bar.innerHTML = `<button class="xf-btn">r · hot reload</button><button class="xf-btn ghost">R · hot restart</button>`;
      const [r, R] = bar.querySelectorAll("button");
      r.onclick = () => { color = color === "#0f8b8d" ? "#d1495b" : "#0f8b8d"; draw(); onInfo("Hot reload (r). ", "Le nouveau code (couleur du prix) est injecté, mais l'<b>état est conservé</b> : les cœurs restent rouges."); };
      R.onclick = () => { fav = [false, false, false]; draw(); onInfo("Hot restart (R). ", "L'application redémarre depuis <code>main()</code> : l'<b>état est réinitialisé</b>, les cœurs redeviennent gris."); };
      w.appendChild(bar);
      onInfo("Expérience du TP 1. ", "Mettez deux produits en favori, puis testez r et R.");
    },
    setstate(w, d, onInfo) {
      let liked = false, useSet = true, rebuilt = 0;
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<label class="xsw"><input type="checkbox" ${useSet ? "checked" : ""}> entourer la modification par <code>setState()</code></label>` +
          phone(`<div style="text-align:center;padding:30px 0"><button class="xph-heart big ${liked ? "on" : ""}">${liked ? "♥" : "♡"}</button><div class="mut" style="margin-top:8px">build() appelée ${rebuilt} fois</div></div>`, "LikeButton");
        ctr.querySelector("input").onchange = (e) => { useSet = e.target.checked; onInfo(useSet ? "Avec setState(). " : "Sans setState(). ", useSet ? "Flutter est prévenu et rappelle build()." : "La variable change, mais Flutter n'est pas prévenu : l'écran ne bouge pas."); };
        ctr.querySelector(".xph-heart").onclick = () => {
          if (useSet) { liked = !liked; rebuilt++; draw(); onInfo("setState(() { isLiked = !isLiked; }). ", "Appui → setState() modifie isLiked → Flutter rappelle build() → l'écran affiche le nouvel état."); }
          else { liked = !liked; onInfo("isLiked = !isLiked; (sans setState). ", `La variable vaut maintenant <b>${liked}</b>, mais l'écran n'est <b>pas</b> mis à jour.`); }
        };
      };
      draw(); onInfo("Le cycle de setState(). ", "Cochez ou décochez setState(), puis appuyez sur le cœur.");
    },
    axis(w, d, onInfo) {
      let dir = "Row", main = "start", cross = "center";
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const vals = ["start", "center", "end", "spaceBetween", "spaceAround", "spaceEvenly"], css = { start: "flex-start", center: "center", end: "flex-end", spaceBetween: "space-between", spaceAround: "space-around", spaceEvenly: "space-evenly" };
      const draw = () => {
        ctr.innerHTML = `<div class="xctl"><select data-x="dir">${["Row", "Column"].map((v) => `<option ${v === dir ? "selected" : ""}>${v}</option>`).join("")}</select>
          <select data-x="main">${vals.map((v) => `<option ${v === main ? "selected" : ""}>${v}</option>`).join("")}</select>
          <select data-x="cross">${["start", "center", "end"].map((v) => `<option ${v === cross ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="xax" style="flex-direction:${dir === "Row" ? "row" : "column"};justify-content:${css[main]};align-items:${css[cross]}"><span>1</span><span>2</span><span>3</span></div>
          <pre class="xc-mini">${hl(`${dir}(\n  mainAxisAlignment: MainAxisAlignment.${main},\n  crossAxisAlignment: CrossAxisAlignment.${cross},\n  children: [w1, w2, w3],\n)`)}</pre>`;
        ctr.querySelectorAll("select").forEach((s) => s.onchange = () => { if (s.dataset.x === "dir") dir = s.value; if (s.dataset.x === "main") main = s.value; if (s.dataset.x === "cross") cross = s.value; draw(); onInfo(`${dir} · ${main}. `, dir === "Row" ? "Row : axe principal horizontal, axe secondaire vertical." : "Column : axe principal vertical, axe secondaire horizontal."); });
      };
      draw(); onInfo("Axes de Row et Column. ", "Changez les valeurs : mainAxisAlignment agit sur l'axe principal, crossAxisAlignment sur l'axe secondaire.");
    },
    textstyle(w, d, onInfo) {
      const st = { size: 28, weight: "bold", color: "blue", spacing: 1.5, italic: false, deco: "none" };
      const colors = { blue: "#1e63d6", red: "#d1495b", teal: "#0f8b8d", grey: "#6b7280" };
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<div class="xctl"><label>fontSize <input type="range" min="12" max="40" value="${st.size}" data-x="size"></label>
          <select data-x="weight">${["normal", "w300", "bold"].map((v) => `<option ${v === st.weight ? "selected" : ""}>${v}</option>`).join("")}</select>
          <select data-x="color">${Object.keys(colors).map((v) => `<option ${v === st.color ? "selected" : ""}>${v}</option>`).join("")}</select>
          <label><input type="checkbox" data-x="italic" ${st.italic ? "checked" : ""}> italic</label>
          <select data-x="deco">${["none", "underline", "lineThrough"].map((v) => `<option ${v === st.deco ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="xprev" style="font-size:${st.size}px;font-weight:${st.weight === "bold" ? 700 : st.weight === "w300" ? 300 : 400};color:${colors[st.color]};letter-spacing:${st.spacing}px;font-style:${st.italic ? "italic" : "normal"};text-decoration:${st.deco === "lineThrough" ? "line-through" : st.deco}">Hello Flutter !</div>
          <pre class="xc-mini">${hl(`Text(\n  'Hello Flutter !',\n  style: TextStyle(\n    fontSize: ${st.size},\n    fontWeight: FontWeight.${st.weight},\n    color: Colors.${st.color},${st.italic ? "\n    fontStyle: FontStyle.italic," : ""}${st.deco !== "none" ? `\n    decoration: TextDecoration.${st.deco},` : ""}\n    letterSpacing: ${st.spacing},\n  ),\n)`)}</pre>`;
        ctr.querySelectorAll("[data-x]").forEach((el) => el.oninput = el.onchange = () => { const k = el.dataset.x; st[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value; draw(); });
      };
      draw(); onInfo("Atelier TextStyle. ", "Modifiez les propriétés : le code Dart se met à jour en dessous.");
    },
    expanded(w, d, onInfo) {
      let mode = "none";
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        const txt = "Un nom très long qui ne tient pas sur une seule ligne";
        const middle = mode === "none" ? `<span class="xex-t nowrap">${txt}</span>` : mode === "expanded" ? `<span class="xex-t" style="flex:1">${txt}</span>` : `<span class="xex-t" style="flex:2;background:#e4f6ec">flex: 2</span><span class="xex-t" style="flex:1;background:#fdf3dc">flex: 1</span>`;
        ctr.innerHTML = `<div class="xctl">${[["none", "sans Expanded"], ["expanded", "Expanded"], ["flex", "flex 2 / 1"]].map(([v, l]) => `<button class="chip ${mode === v ? "sel" : ""}" data-v="${v}">${l}</button>`).join("")}</div>
          <div class="xex ${mode === "none" ? "over" : ""}"><span class="xex-i">👤</span>${middle}<span class="xex-i">♡</span></div>
          ${mode === "none" ? `<div class="xex-msg">A RenderFlex overflowed by 147 pixels on the right.</div>` : ""}`;
        ctr.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => { mode = b.dataset.v; draw(); onInfo(mode === "none" ? "Débordement. " : mode === "expanded" ? "Expanded. " : "flex. ", mode === "none" ? "La somme des enfants dépasse la largeur : bande jaune et noire (erreur de mise en page, pas un plantage)." : mode === "expanded" ? "Le texte prend toute la place restante et passe à la ligne." : "Avec flex: 2 et flex: 1, le premier prend deux fois plus de place que le second."); });
      };
      draw(); onInfo("Partager l'espace. ", "Comparez une Row sans et avec Expanded.");
    },
    lazy(w, d, onInfo) {
      let n = 1000;
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        const visible = Math.min(n, 9);
        ctr.innerHTML = `<div class="xctl"><label>Nombre d'éléments : <b>${n}</b> <input type="range" min="10" max="10000" step="10" value="${n}"></label></div>
          <div class="xlz"><div><div class="xlz-h">Column (dans un SingleChildScrollView)</div><div class="xlz-big bad">${n}</div><div class="mut">widgets construits dès le départ</div></div>
          <div><div class="xlz-h">ListView.builder</div><div class="xlz-big good">${visible + (n > visible ? 2 : 0)}</div><div class="mut">visibles (+ une petite marge), puis à la demande</div></div></div>`;
        ctr.querySelector("input").oninput = (e) => { n = +e.target.value; draw(); };
      };
      draw(); onInfo("Eager vs lazy. ", "ListView.builder / GridView.builder n'appellent itemBuilder que pour les éléments visibles : 10 000 éléments restent aussi rapides que 10.");
    },
    grid(w, d, onInfo) {
      const g = { count: 2, spacing: 12, ratio: 0.75 };
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<div class="xctl"><label>crossAxisCount <input type="range" min="1" max="4" value="${g.count}" data-x="count"> ${g.count}</label>
          <label>spacing <input type="range" min="0" max="24" value="${g.spacing}" data-x="spacing"> ${g.spacing}</label>
          <label>childAspectRatio <input type="range" min="0.5" max="1.5" step="0.05" value="${g.ratio}" data-x="ratio"> ${g.ratio}</label></div>
          <div class="xgr" style="grid-template-columns:repeat(${g.count},1fr);gap:${g.spacing / 2}px">${Array.from({ length: 6 }, (_, k) => `<div style="aspect-ratio:${g.ratio}">${["Tunis", "Sfax", "Sousse", "Bizerte", "Gabès", "Nabeul"][k]}</div>`).join("")}</div>
          <pre class="xc-mini">${hl(`gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(\n  crossAxisCount: ${g.count},\n  mainAxisSpacing: ${g.spacing},\n  crossAxisSpacing: ${g.spacing},\n  childAspectRatio: ${g.ratio},\n),`)}</pre>`;
        ctr.querySelectorAll("[data-x]").forEach((el) => el.oninput = () => { g[el.dataset.x] = +el.value; draw(); onInfo("gridDelegate. ", g.ratio < 1 ? "Ratio < 1 : cases plus hautes que larges (utile si le contenu déborde)." : g.ratio === 1 ? "Ratio 1 : cases carrées." : "Ratio > 1 : cases plus larges que hautes."); });
      };
      draw(); onInfo("Configurer la grille. ", "childAspectRatio = largeur / hauteur d'une case.");
    },
    navstack(w, d, onInfo) {
      let stack = ["Accueil"], result = null;
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<div class="xns">${stack.map((s, k) => `<div class="xns-s ${k === stack.length - 1 ? "top" : ""}" style="z-index:${k}">${s}${k === stack.length - 1 ? " <i>(visible)</i>" : ""}</div>`).reverse().join("")}</div>
          <div class="xf-bar"><button class="xf-btn" data-a="push">Navigator.push(Détail)</button><button class="xf-btn" data-a="choice">await push(ChoixCouleur)</button><button class="xf-btn ghost" data-a="pop">Navigator.pop</button>${stack[stack.length - 1] === "ChoixCouleur" ? `<button class="xf-btn" data-a="red">pop(context, 'Rouge')</button>` : ""}</div>
          <div class="mut">${result !== null ? `Valeur reçue par l'écran appelant : <b>${result}</b>` : ""}</div>`;
        ctr.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => {
          const a = b.dataset.a;
          if (a === "push") { stack.push("Détail"); onInfo("push. ", "Un nouvel écran est posé sur la pile ; la flèche de retour apparaît dans son AppBar."); }
          if (a === "choice") { stack.push("ChoixCouleur"); result = null; onInfo("await Navigator.push. ", "Renvoie un Future : la fonction (async) est en pause jusqu'à la fermeture de l'écran."); }
          if (a === "pop") { if (stack.length > 1) { const top = stack.pop(); if (top === "ChoixCouleur") { result = "null"; onInfo("pop sans valeur. ", "L'utilisateur revient en arrière sans choisir : l'appelant reçoit null (d'où String?)."); } else onInfo("pop. ", "L'écran du dessus est retiré : le précédent réapparaît."); } else onInfo("Pile. ", "Accueil est la base : rien à retirer."); }
          if (a === "red") { stack.pop(); result = "'Rouge'"; onInfo("pop(context, 'Rouge'). ", "L'écran se ferme en renvoyant une valeur, récupérée par await."); }
          draw();
        });
      };
      draw(); onInfo("La pile d'écrans. ", "push pose un écran, pop retire celui du dessus.");
    },
    nulllab(w, d, onInfo) {
      let val = "null";
      const exprs = [["utilisateur?.toUpperCase()", (v) => v === null ? "null" : v.toUpperCase()], ["utilisateur ?? 'Invité'", (v) => v ?? "Invité"], ["utilisateur!.length", (v) => { if (v === null) throw 0; return String(v.length); }], ["utilisateur?.length ?? 0", (v) => v === null ? "0" : String(v.length)]];
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        const v = val === "null" ? null : val;
        ctr.innerHTML = `<div class="xctl">String? utilisateur = <select>${["null", "amira"].map((x) => `<option ${x === val ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <table class="xt">${exprs.map(([e, f]) => { let r; try { r = `<span class="good">${f(v)}</span>`; } catch { r = `<span class="bad">💥 plantage à l'exécution</span>`; } return `<tr><td><code>${esc(e)}</code></td><td>${r}</td></tr>`; }).join("")}</table>`;
        ctr.querySelector("select").onchange = (e) => { val = e.target.value; draw(); onInfo(val === "null" ? "utilisateur vaut null. " : "utilisateur vaut 'amira'. ", val === "null" ? "?. renvoie null sans planter, ?? fournit la valeur de secours, ! plante." : "Tout fonctionne normalement."); };
      };
      draw(); onInfo("Laboratoire de la null safety. ", "Changez la valeur de la variable et observez chaque opérateur.");
    },
    stars(w, d, onInfo) {
      let r = 3.9;
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<div class="xctl"><label>rating <input type="range" min="0" max="5" step="0.1" value="${r}"> <b>${r.toFixed(1)}</b></label></div>
          <div class="xst">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= r ? "on" : ""}">${i <= r ? "★" : "☆"}</span>`).join("")} <small>${r.toFixed(1)}</small></div>
          <pre class="xc-mini">${hl("for (int i = 1; i <= 5; i++)\n  Icon(i <= r ? Icons.star : Icons.star_border),")}</pre>`;
        ctr.querySelector("input").oninput = (e) => { r = +e.target.value; draw(); onInfo(`${Math.floor(r)} étoile(s) pleine(s). `, "Une étoile i est pleine seulement si i <= rating : pas d'arrondi, cela revient à la partie entière."); };
      };
      draw(); onInfo("RatingStars (TP 3). ", "Pour 3.9 : 1, 2 et 3 ≤ 3.9 mais 4 > 3.9 → 3 étoiles pleines.");
    },
    button(w, d, onInfo) {
      let stock = 12, snack = false;
      const ctr = document.createElement("div"); w.appendChild(ctr);
      const draw = () => {
        ctr.innerHTML = `<div class="xctl"><label>stock <input type="range" min="0" max="20" value="${stock}"> <b>${stock}</b></label></div>` +
          phone(`<div style="padding:14px"><b>Lampe de chevet</b><div class="mut">${stock > 0 ? `En stock (${stock})` : "Rupture de stock"}</div></div>${snack ? `<div class="xph-snack">Lampe de chevet ajouté au panier</div>` : ""}<button class="xph-fill" ${stock > 0 ? "" : "disabled"}>🛒 Ajouter au panier</button>`, "Détail");
        ctr.querySelector("input").oninput = (e) => { stock = +e.target.value; snack = false; draw(); onInfo(stock > 0 ? "onPressed: () {…} " : "onPressed: null ", stock > 0 ? "Le bouton est actif." : "Avec null, le bouton est désactivé et grisé."); };
        ctr.querySelector(".xph-fill").onclick = () => { snack = true; draw(); onInfo("SnackBar. ", "ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('…'))) : message temporaire en bas de l'écran."); setTimeout(() => { snack = false; draw(); }, 2500); };
      };
      draw(); onInfo("Bouton désactivable (TP 3). ", "onPressed: product.inStock ? () { … } : null");
    },
    listtile(w, d, onInfo) {
      const ctr = document.createElement("div"); w.appendChild(ctr);
      ctr.innerHTML = phone(`<div class="xlt"><span data-z="leading" class="xlt-l">A</span><span class="xlt-mid"><b data-z="title">Amira Ben Salah</b><span data-z="subtitle" class="mut">Tunis</span></span><span data-z="trailing" class="xlt-r">›</span></div>`, "Contacts");
      const info = { leading: "leading : icône ou image à gauche (ici un CircleAvatar).", title: "title : le titre de la ligne.", subtitle: "subtitle : le sous-titre, sous le titre.", trailing: "trailing : l'élément à droite (ici Icons.chevron_right)." };
      ctr.querySelectorAll("[data-z]").forEach((el) => el.onclick = () => onInfo(el.dataset.z + ". ", info[el.dataset.z]));
      onInfo("Les zones d'un ListTile. ", "Cliquez sur chaque zone. onTap réagit à l'appui sur toute la ligne.");
    },
    layers(w, d, onInfo) {
      const L = [["Applications", "Les programmes d'application (WhatsApp, votre app Flutter…)."], ["Bibliothèques du SE (OS libraries)", "Les services du système utilisés par les applications."], ["Base du SE et noyau (Kernel)", "Gère processus, mémoire, entrées/sorties et fichiers."], ["Matériel bas niveau et pilotes du constructeur", "Le matériel et ses pilotes."]];
      const ctr = document.createElement("div"); w.appendChild(ctr);
      ctr.innerHTML = `<div class="xly">${L.map((l, k) => `<button data-k="${k}">${l[0]}</button>`).join("")}</div><div class="xf-bar"><button class="xf-btn">▶ Une application accède à la caméra</button></div>`;
      ctr.querySelectorAll(".xly button").forEach((b) => b.onclick = () => onInfo(L[b.dataset.k][0] + ". ", L[b.dataset.k][1]));
      ctr.querySelector(".xf-bar button").onclick = () => { const bs = ctr.querySelectorAll(".xly button"); bs.forEach((b) => b.classList.remove("on")); bs.forEach((b, k) => setTimeout(() => { bs.forEach((x) => x.classList.remove("on")); b.classList.add("on"); }, k * 600)); onInfo("Abstraction. ", "L'application ne dialogue jamais directement avec le matériel : bibliothèques → noyau → pilotes."); };
      onInfo("Architecture en couches. ", "Cliquez sur une couche, ou lancez l'animation.");
    },
  };
  function demo(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-demo");
    head(wrap, d.title, d.sub);
    (DEMOS[d.kind] || (() => {}))(wrap, d, onInfo);
    return api;
  }

  window.__EXTRA_VIS = { code, codeFill, predict, sort, match, compare, tree, demo };
})();

/* Visuels de calcul pour le livre « Gestion de la technologie » (OPT et MRP).
   Ajoutés à window.__EXTRA_VIS (même signature que les visuels DOM du moteur). */
(function () {
  const V = window.__EXTRA_VIS || (window.__EXTRA_VIS = {});
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fr = (x) => (Math.round(x * 100) / 100).toLocaleString("fr-FR");
  const num = (s) => { s = String(s).trim().replace(/\s/g, "").replace(",", "."); return s === "" ? null : Number(s); };
  function mk(t, cls) {
    t.classList.add("dom-visual");
    const w = document.createElement("div"); w.className = "xv " + (cls || ""); t.appendChild(w);
    return { wrap: w, api: { dispose: () => { t.innerHTML = ""; t.classList.remove("dom-visual"); }, resize: () => {} } };
  }
  const head = (w, title, sub) => w.insertAdjacentHTML("beforeend", `<div class="xv-title">${title || ""}</div>${sub ? `<div class="xv-sub">${sub}</div>` : ""}`);

  /* ---------- 1. Chaîne de postes (goulot, stocks, scénarios) ---------- */
  // data : {title, sub, postes:[{n,cap,down?,buffer?}], hours, unit, demand:{min,max,step,val}?, scen:[{label,caps:{i:cap},down:{i:h},hours,buffer:{i:true},info}], showUtil}
  function flow(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-flow");
    head(wrap, d.title, d.sub);
    const ctr = document.createElement("div"); wrap.appendChild(ctr);
    const bar = document.createElement("div"); bar.className = "xf-bar"; wrap.appendChild(bar);
    const out = document.createElement("div"); out.className = "xfl-sum"; wrap.appendChild(out);
    let sc = 0, H = d.hours || 1, dem = d.demand ? d.demand.val : null;
    function compute() {
      const s = d.scen ? d.scen[sc] : {};
      const P = d.postes.map((p, i) => ({ n: p.n, cap: (s.caps && s.caps[i] != null) ? s.caps[i] : p.cap, down: (s.down && s.down[i] != null) ? s.down[i] : (p.down || 0), buffer: (s.buffer && s.buffer[i]) || p.buffer }));
      const h = s.hours || H;
      let inflow = Infinity;
      P.forEach((p) => { p.pot = p.cap * Math.max(0, h - p.down); p.prod = p.buffer ? p.pot : Math.min(inflow, p.pot); p.stockIn = inflow === Infinity ? null : inflow - p.prod; inflow = p.prod; p.util = p.cap ? p.prod / (p.cap * h) : 0; });
      return { P, h, s };
    }
    function draw() {
      const { P, h, s } = compute();
      const minCap = Math.min(...P.map((p) => p.cap));
      const u = d.unit || "p";
      let html = `<div class="xfl"><div class="xfl-end">Matière première</div>`;
      P.forEach((p, i) => {
        if (i > 0) { const st = p.stockIn; html += `<div class="xfl-arr"><span>↓</span>${st ? `<div class="xfl-stock ${st < 0 ? "neg" : ""}" title="stock entre les postes">▲ ${fr(st)}</div>` : ""}</div>`; }
        else html += `<div class="xfl-arr"><span>↓</span></div>`;
        const isG = dem != null ? p.cap <= dem : p.cap === minCap;
        html += `<button class="xfl-p ${isG ? "g" : ""}" data-i="${i}"><b>${esc(p.n)}</b><span>Capacité ${fr(p.cap)} ${u}/h</span>${p.down ? `<span class="dn">arrêt / réglage ${fr(p.down)} h</span>` : ""}<span class="pr">Produit ${fr(p.prod)} ${u}</span>${d.showUtil ? `<span class="ut">Utilisation ${Math.round(p.util * 100)} %</span>` : ""}${isG ? `<em>goulot</em>` : ""}</button>`;
      });
      html += `<div class="xfl-arr"><span>↓</span></div><div class="xfl-end">Pièces finies : <b>${fr(P[P.length - 1].prod)} ${u}</b></div></div>`;
      ctr.innerHTML = html;
      ctr.querySelectorAll(".xfl-p").forEach((b) => b.onclick = () => {
        const p = P[+b.dataset.i];
        onInfo(p.n + ". ", `Capacité ${fr(p.cap)} ${u}/h × ${fr(h - p.down)} h disponibles = ${fr(p.pot)} ${u} possibles. ${p.buffer ? "Alimenté par un stock amont : il produit tout son potentiel." : `Il reçoit ${p.stockIn == null ? "la matière première sans limite" : fr(p.prod + p.stockIn) + " " + u} et produit ${fr(p.prod)} ${u}.`} ${p.stockIn > 0 ? `Stock qui s'accumule devant lui : ${fr(p.stockIn)} ${u}.` : ""}`);
      });
      let sum = `Sur <b>${fr(h)} h</b> : sortie = <b>${fr(P[P.length - 1].prod)} ${u}</b>, fixée par le poste le plus faible.`;
      if (dem != null) { const ok = minCap >= dem; sum = `Demande <b>${fr(dem)} ${u}/h</b> · sortie maximale <b>${fr(minCap)} ${u}/h</b> → ${ok ? (minCap === dem ? "demande tout juste couverte : le poste à capacité = demande est un goulot (aucune marge)." : "demande couverte, aucun goulot.") : "demande non couverte : les postes en rouge sont des goulots."}`; }
      out.innerHTML = sum + (s && s.note ? `<div class="xv-sub">${s.note}</div>` : "");
    }
    if (d.scen) d.scen.forEach((x, k) => { const b = document.createElement("button"); b.className = "xf-btn" + (k ? " ghost" : ""); b.textContent = x.label; b.onclick = () => { sc = k; bar.querySelectorAll(".xf-btn").forEach((y, j) => y.classList.toggle("ghost", j !== k)); draw(); onInfo(x.label + ". ", x.info || ""); }; bar.appendChild(b); });
    if (d.hoursSlider) { const l = document.createElement("label"); l.className = "xfl-sl"; l.innerHTML = `Durée <input type="range" min="1" max="${d.hoursSlider}" value="${H}"> <b>${H} h</b>`; const r = l.querySelector("input"); r.oninput = () => { H = +r.value; l.querySelector("b").textContent = H + " h"; draw(); }; bar.appendChild(l); }
    if (d.demand) { const l = document.createElement("label"); l.className = "xfl-sl"; l.innerHTML = `Besoin client <input type="range" min="${d.demand.min}" max="${d.demand.max}" step="${d.demand.step || 10}" value="${dem}"> <b>${dem} p/h</b>`; const r = l.querySelector("input"); r.oninput = () => { dem = +r.value; l.querySelector("b").textContent = dem + " p/h"; draw(); }; bar.appendChild(l); }
    draw();
    onInfo(d.infoTitle || "Simulation du flux. ", d.info || "Cliquez sur un poste pour voir le calcul. Les triangles ▲ sont les stocks qui s'accumulent.");
    return api;
  }

  /* ---------- 2. Exercice de calcul guidé ---------- */
  // data : {title, sub, intro(html), steps:[{q, a:number, unit, tol, sol(html)}], final(html)}
  function calc(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-calc");
    head(wrap, d.title, d.sub || "Calculez, tapez le résultat (virgule ou point acceptés), puis Vérifier.");
    if (d.intro) wrap.insertAdjacentHTML("beforeend", `<div class="xca-intro">${d.intro}</div>`);
    const list = document.createElement("div"); list.className = "xca-list"; wrap.appendChild(list);
    d.steps.forEach((s, k) => {
      const row = document.createElement("div"); row.className = "xca-row";
      row.innerHTML = `<div class="xca-q"><span class="xca-n">${k + 1}</span>${s.q}</div><div class="xca-a"><input class="xca-in" inputmode="decimal" autocomplete="off"> <span>${s.unit || ""}</span><span class="xca-v"></span></div><div class="xca-sol" hidden>${s.sol || ""}</div>`;
      list.appendChild(row);
    });
    const bar = document.createElement("div"); bar.className = "xf-bar";
    bar.innerHTML = `<button class="xf-btn">Vérifier</button><button class="xf-btn ghost">Voir la correction</button><span class="xf-score"></span>`;
    wrap.appendChild(bar);
    const [bv, bs] = bar.querySelectorAll("button"), score = bar.querySelector(".xf-score");
    const rows = [...list.children];
    bv.onclick = () => {
      let ok = 0;
      rows.forEach((r, k) => {
        const s = d.steps[k], v = num(r.querySelector("input").value), tol = s.tol != null ? s.tol : 0.011;
        const good = v != null && Math.abs(v - s.a) <= tol;
        r.classList.toggle("good", good); r.classList.toggle("bad", !good); ok += good;
        r.querySelector(".xca-v").textContent = good ? "✓" : "✗";
      });
      score.textContent = `${ok} / ${rows.length}`;
      onInfo(ok === rows.length ? "Tout est juste. " : "Pas encore. ", ok === rows.length ? (d.final || "") : "Corrigez les lignes en rouge, ou ouvrez la correction.");
    };
    bs.onclick = () => { rows.forEach((r, k) => { r.querySelector(".xca-sol").hidden = false; }); onInfo("Correction. ", d.final || ""); };
    onInfo(d.infoTitle || "Exercice de calcul. ", d.info || "Chaque ligne se corrige séparément.");
    return api;
  }

  /* ---------- 3. Fiche MRP (calcul lot pour lot) ---------- */
  // data : {title, sub, art, si, delai, ss, lot, bb:[...], ol:[...], src(html), mode:"fill"|"show", weeks}
  function mrpCompute(d) {
    const n = d.bb.length, L = d.delai || 1, ss = d.ss || 0, ol = d.ol || [];
    const bn = [], sp = [], fin = [], deb = new Array(n + 1).fill(0);
    let prev = d.si, late = 0;
    for (let w = 0; w < n; w++) {
      const dispo = prev + (ol[w] || 0);
      const need = d.bb[w] + ss - dispo;
      bn[w] = Math.max(0, need);
      fin[w] = bn[w]; // lot pour lot
      sp[w] = dispo + fin[w] - d.bb[w];
      prev = sp[w];
      const s = w + 1 - L; // semaine de début (1..n), 0 ou moins = en retard
      if (fin[w]) { if (s >= 1) deb[s] += fin[w]; else { deb[0] += fin[w]; late += fin[w]; } }
    }
    return { bn, sp, fin, deb, late };
  }
  function mrp(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-mrp");
    head(wrap, d.title, d.sub || (d.mode === "fill" ? "Complétez les cases blanches (case vide = 0), puis Vérifier. « Pas à pas » remplit la fiche semaine par semaine." : "Cliquez « Pas à pas » pour voir le calcul semaine par semaine."));
    const n = d.bb.length, R = mrpCompute(d);
    const W = [...Array(n)].map((_, k) => k + 1);
    const cell = (key, k, val, editable) => editable ? `<td><input class="xmr-in" data-key="${key}" data-k="${k}" inputmode="numeric" autocomplete="off"></td>` : `<td class="giv">${val}</td>`;
    const ed = d.mode === "fill";
    const tb = document.createElement("table"); tb.className = "xmr";
    tb.innerHTML = `<tr class="hd"><th>Article : ${esc(d.art)}</th><th colspan="${n + 1}">Stock initial <b>${d.si}</b> · Délai <b>${d.delai || 1}</b> · Stock de sécurité <b>${d.ss || 0}</b> · ${d.lot || "Lot pour lot"}</th></tr>
      <tr class="wk"><th>Semaine</th><th>0</th>${W.map((w) => `<th>${w}</th>`).join("")}</tr>
      <tr><th>Besoin brut</th><td></td>${d.bb.map((v) => `<td class="giv bb">${v}</td>`).join("")}</tr>
      <tr><th>Ordres lancés</th><td></td>${W.map((w, k) => `<td class="giv">${(d.ol && d.ol[k]) || ""}</td>`).join("")}</tr>
      <tr><th>Besoin net</th><td></td>${W.map((w, k) => cell("bn", k, R.bn[k], ed)).join("")}</tr>
      <tr><th>Stock prévisionnel</th><td class="giv">${d.si}</td>${W.map((w, k) => cell("sp", k, R.sp[k], ed)).join("")}</tr>
      <tr><th>Ordre prévu · fin</th><td></td>${W.map((w, k) => cell("fin", k, R.fin[k] || "", ed)).join("")}</tr>
      <tr><th>Ordre prévu · début</th>${[0, ...W].map((w) => cell("deb", w, R.deb[w] || "", ed)).join("")}</tr>`;
    
    wrap.appendChild(tb);
    if (d.src) wrap.insertAdjacentHTML("beforeend", `<div class="xv-sub">${d.src}</div>`);
    const bar = document.createElement("div"); bar.className = "xf-bar";
    bar.innerHTML = `${ed ? `<button class="xf-btn">Vérifier</button>` : ""}<button class="xf-btn ghost">▶ Pas à pas</button>${ed ? `<button class="xf-btn ghost">Solution</button>` : ""}<span class="xf-score"></span>`;
    wrap.appendChild(bar);
    const btns = bar.querySelectorAll("button"), score = bar.querySelector(".xf-score");
    const truth = (key, k) => key === "deb" ? (R.deb[k] || 0) : (R[key][k] || 0);
    // cases non éditables (mode show) : on les masque puis le pas à pas les révèle
    
    if (!ed) { [...tb.rows].forEach((tr, ri) => { if (ri >= 4) [...tr.children].slice(1).forEach((td, ci) => { if (ri === 7 || ci > 0) { td.dataset.v = td.textContent; td.textContent = ""; td.dataset.w = ci; } }); }); }
    let step = 0;
    function explain(w) {
      const k = w - 1, prev = k === 0 ? d.si : R.sp[k - 1], olw = (d.ol && d.ol[k]) || 0, ss = d.ss || 0, L = d.delai || 1;
      let txt = `Disponible = stock précédent ${prev}${olw ? ` + ordres lancés ${olw}` : ""} = ${prev + olw}. Besoin brut ${d.bb[k]}${ss ? ` + stock de sécurité ${ss}` : ""}. `;
      txt += R.bn[k] ? `Il manque ${R.bn[k]} → besoin net ${R.bn[k]}, ordre à recevoir (fin) en S${w}, à lancer (début) en S${w - L}${w - L < 1 ? " : semaine passée, l'ordre est EN RETARD" : ""}. Stock prévisionnel ${R.sp[k]}.` : `Le stock suffit → besoin net 0, stock prévisionnel ${prev + olw} − ${d.bb[k]} = ${R.sp[k]}.`;
      return txt;
    }
    function revealWeek(w) {
      if (ed) {
        tb.querySelectorAll(`.xmr-in[data-k="${w - 1}"]:not([data-key="deb"]), .xmr-in[data-key="deb"][data-k="${w - (d.delai || 1)}"]`).forEach((i) => { i.value = truth(i.dataset.key, +i.dataset.k) || (i.dataset.key === "bn" || i.dataset.key === "sp" ? 0 : ""); i.classList.add("shown"); });
        if (w - (d.delai || 1) < 1) tb.querySelectorAll(`.xmr-in[data-key="deb"][data-k="0"]`).forEach((i) => { i.value = R.deb[0] || ""; i.classList.add("shown"); });
      } else {
        tb.querySelectorAll("td[data-w]").forEach((td) => { const isDeb = td.parentNode === tb.rows[7]; const ww = +td.dataset.w; if ((!isDeb && ww === w) || (isDeb && (ww === w - (d.delai || 1) || (ww === 0 && w - (d.delai || 1) < 1)))) { td.textContent = td.dataset.v; td.classList.add("rev"); if (isDeb && ww === 0 && td.textContent) td.classList.add("late"); } });
      }
      tb.querySelectorAll("tr.wk th").forEach((th, j) => th.classList.toggle("on", j === w + 1));
      onInfo(`Semaine ${w}. `, explain(w) + (w === n && R.late ? ` Bilan : ${R.late} unités auraient dû être lancées avant la semaine 1 (retard) : on les lance d'urgence en S1 avec l'ordre prévu, soit ${R.late + (R.deb[1] || 0)} en S1.` : ""));
    }
    const bStep = ed ? btns[1] : btns[0];
    bStep.onclick = () => { step = step >= n ? 1 : step + 1; if (step === 1 && !ed) tb.querySelectorAll("td[data-w]").forEach((td) => { td.textContent = ""; td.classList.remove("rev"); }); revealWeek(step); bStep.textContent = step >= n ? "↺ Recommencer" : `▶ Semaine ${step + 1}`; };
    if (ed) {
      btns[0].onclick = () => {
        let ok = 0, tot = 0;
        tb.querySelectorAll(".xmr-in").forEach((i) => { const v = num(i.value) || 0, g = v === truth(i.dataset.key, +i.dataset.k); i.classList.toggle("good", g); i.classList.toggle("bad", !g); ok += g; tot++; });
        score.textContent = `${ok} / ${tot}`;
        onInfo(ok === tot ? "Fiche juste. " : "À revoir. ", ok === tot ? (d.done || "") : "Les cases rouges sont fausses. Rappel : BN = BB + SS − (stock précédent + ordres lancés), jamais négatif ; ordre début = ordre fin décalé du délai.");
      };
      btns[2].onclick = () => { for (let w = 1; w <= n; w++) revealWeek(w); onInfo("Solution. ", d.done || ""); };
    }
    onInfo(d.infoTitle || `Fiche MRP de ${d.art}. `, d.info || "Ligne par ligne : besoin brut → besoin net → stock prévisionnel → ordre prévu (fin, puis début décalé du délai).");
    return api;
  }

  /* ---------- 4. Lot de transfert (règle 7) ---------- */
  // data : {title, postes:[{n,cap}], lot, options:[140,70,35]}
  function lots(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-lots");
    head(wrap, d.title, d.sub || "Choisissez la taille du lot de transfert (temps de réglage non comptés).");
    const bar = document.createElement("div"); bar.className = "xf-bar"; wrap.appendChild(bar);
    const g = document.createElement("div"); g.className = "xlo"; wrap.appendChild(g);
    const sum = document.createElement("div"); sum.className = "xfl-sum"; wrap.appendChild(sum);
    function sim(tl) {
      const nb = Math.ceil(d.lot / tl), P = d.postes.map(() => []);
      d.postes.forEach((p, i) => { let free = 0; for (let b = 0; b < nb; b++) { const q = Math.min(tl, d.lot - b * tl), dur = q / p.cap * 60; const st = Math.max(free, i ? P[i - 1][b][1] : 0); P[i].push([st, st + dur]); free = st + dur; } });
      return { P, end: Math.max(...P[P.length - 1].map((x) => x[1])) };
    }
    const base = sim(d.lot).end;
    const hm = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")}`;
    function draw(tl) {
      const { P, end } = sim(tl), M = base;
      g.innerHTML = d.postes.map((p, i) => `<div class="xlo-r"><span>${esc(p.n)} <i>${p.cap} p/h</i></span><div class="xlo-t">${P[i].map((x) => `<div class="xlo-b" style="left:${x[0] / M * 100}%;width:${(x[1] - x[0]) / M * 100}%"></div>`).join("")}</div></div>`).join("") + `<div class="xlo-r"><span></span><div class="xlo-ax"><b style="left:${end / M * 100}%">fin ${hm(end)}</b></div></div>`;
      sum.innerHTML = `Lot de transfert <b>${tl}</b> pièces : ${Math.ceil(d.lot / tl)} transfert(s). Durée totale <b>${hm(end)}</b>${tl < d.lot ? ` au lieu de ${hm(base)} : gain <b>${hm(base - end)}</b>.` : "."}`;
      onInfo(`Lot de transfert ${tl}. `, tl < d.lot ? `Le poste suivant commence dès qu'un petit lot de ${tl} pièces arrive : les opérations se chevauchent. Le lot de production reste ${d.lot} (pas de réglage en plus).` : `Chaque poste attend que les ${d.lot} pièces soient finies au poste précédent : les opérations sont en série.`);
    }
    d.options.forEach((o, k) => { const b = document.createElement("button"); b.className = "xf-btn" + (k ? " ghost" : ""); b.textContent = `Transfert ${o}`; b.onclick = () => { bar.querySelectorAll(".xf-btn").forEach((y) => y.classList.toggle("ghost", y !== b)); draw(o); }; bar.appendChild(b); });
    draw(d.options[0]);
    return api;
  }

  /* ---------- 5. Trouver le goulot par les retards ---------- */
  // data : {title, prods:[{n, comps:[..], late:bool}], comps:[...], answer, why}
  function retards(t, d, { onInfo }) {
    const { wrap, api } = mk(t, "xv-ret");
    head(wrap, d.title, d.sub || "Cliquez sur le composant que vous désignez comme goulot.");
    const tb = document.createElement("table"); tb.className = "xt xret";
    tb.innerHTML = `<tr><th>Composant</th>${d.prods.map((p) => `<th>${p.n}<br><span class="${p.late ? "lt" : "ok"}">${p.late ? "en retard" : "à l'heure"}</span></th>`).join("")}</tr>` +
      d.comps.map((c) => `<tr><td><button class="chip" data-c="${c}">${c}</button></td>${d.prods.map((p) => `<td>${p.comps.includes(c) ? "●" : ""}</td>`).join("")}</tr>`).join("");
    wrap.appendChild(tb);
    tb.querySelectorAll("button.chip").forEach((b) => b.onclick = () => {
      const c = b.dataset.c, good = c === d.answer;
      tb.querySelectorAll("button.chip").forEach((x) => x.classList.remove("good", "bad")); b.classList.add(good ? "good" : "bad");
      const inLate = d.prods.filter((p) => p.late && p.comps.includes(c)).length, inOk = d.prods.filter((p) => !p.late && p.comps.includes(c)).length, nLate = d.prods.filter((p) => p.late).length;
      onInfo(good ? "Bien vu. " : "Non. ", good ? d.why : `${c} est présent dans ${inLate} produit(s) en retard sur ${nLate}${inOk ? ` et dans ${inOk} produit(s) livré(s) à l'heure : il ne peut pas être la cause` : " : il n'explique pas tous les retards"}.`);
    });
    onInfo("Enquête. ", d.info || "Le goulot est commun à tous les produits en retard et absent des produits livrés à l'heure.");
    return api;
  }

  Object.assign(V, { flow, calc, mrp, lots, retards });
})();
