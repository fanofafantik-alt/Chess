/*DATA-START*/
/* ВАЖНО: уроки (массив CATEGORIES) лежат в файле openings.js, который
   подключается в index.html ПЕРЕД этим файлом. */
if (!Array.isArray(window.CATEGORIES)) {
  window.CATEGORIES = [];
  console.error("Не загрузился openings.js: список уроков пуст. Проверьте, что файл лежит рядом с index.html и в нём нет синтаксических ошибок.");
}



    /* ============================================================
       ЗАДАЧИ  (вкладка «Задачи» в левом меню)
       Задачи берутся из файла puzzles.json (база Lichess), он должен лежать
       РЯДОМ с index.html. Формат каждой задачи в файле:
         i — id задачи
         f — позиция в записи FEN ДО первого хода
         m — ходы через пробел (e2e4 — «откуда» и «куда»)
         r — рейтинг задачи (чем больше, тем сложнее)
         t — темы через пробел (mateIn1, fork, pin ...)
       Первый ход m[0] делает СОПЕРНИК — доска сыграет его сама, а вы решаете
       задачу, начиная со второго хода m[1], за противоположную сторону.

       Если файл не загрузился (например, страница открыта просто двойным кликом
       из папки, а не через сайт), показываются встроенные задачи FALLBACK_PUZZLES.
       Они устроены проще: поле d: 1 значит «первого хода соперника нет,
       решать нужно с самого первого хода».
       ============================================================ */
    const PUZZLES_URL = "./puzzles.json";

    // Темы в списке. tags — какие английские теги из puzzles.json входят в тему (null — все задачи).
    const T_THEMES = [
      { name: "Все темы", tags: null, info: "Случайные тактические задачи из базы Lichess — всех тем сразу." },
      { name: "Мат в 1 ход", tags: ["mateIn1"], info: "Найдите ход, после которого у короля нет ни хода, ни защиты." },
      { name: "Мат в 2 хода", tags: ["mateIn2"], info: "Мат за два хода: сначала точный ход, соперник отвечает — и вы ставите мат." },
      { name: "Мат в 3 хода", tags: ["mateIn3"], info: "Мат за три хода: ищите шахи и ходы, которые не оставляют королю выбора." },
      { name: "Вилка / Двойной удар", tags: ["fork"], info: "Одна фигура бьёт сразу две — соперник спасёт только одну." },
      { name: "Связка", tags: ["pin"], info: "Связанная фигура не может двигаться, иначе пропадёт более ценная. Используйте это." },
      { name: "Сквозной удар (копьё)", tags: ["skewer"], info: "Бьём ценную фигуру — она отходит, а за ней остаётся другая, и мы её забираем." },
      { name: "Открытое нападение", tags: ["discoveredAttack"], info: "Уберите свою фигуру с линии — за ней откроется удар другой фигуры." },
      { name: "Выигрыш фигуры", tags: ["hangingPiece", "trappedPiece"], info: "Найдите ход, который выигрывает фигуру: незащищённую или попавшую в ловушку." }
    ];

    // Уровни сложности по рейтингу задачи: до 1000 — лёгкая, 1000–1400 — средняя, выше 1400 — сложная
    const T_LEVELS = [["easy", "Лёгкая"], ["mid", "Средняя"], ["hard", "Сложная"], ["any", "Любая"]];
    const T_LEVEL_NAME = { easy: "Лёгкая", mid: "Средняя", hard: "Сложная" };
    function tLevelOf(r) { return !r ? "mid" : r < 1000 ? "easy" : r <= 1400 ? "mid" : "hard"; }

    // Русские названия тегов (порядок = важность: сверху — то, что показываем в первую очередь)
    const T_TAG_RU = {
      mateIn1: "Мат в 1 ход", mateIn2: "Мат в 2 хода", mateIn3: "Мат в 3 хода", mateIn4: "Мат в 4 хода", mateIn5: "Мат в 5 ходов",
      fork: "Вилка", pin: "Связка", skewer: "Сквозной удар", discoveredAttack: "Открытое нападение",
      discoveredCheck: "Вскрытый шах", doubleCheck: "Двойной шах", hangingPiece: "Выигрыш фигуры", trappedPiece: "Ловушка для фигуры",
      backRankMate: "Мат на последней линии", smotheredMate: "Спёртый мат", arabianMate: "Арабский мат", anastasiaMate: "Мат Анастасии",
      bodenMate: "Мат Бодена", doubleBishopMate: "Мат двумя слонами", dovetailMate: "Мат «ласточкин хвост»", hookMate: "Мат крюком",
      killBoxMate: "Мат в коробке", morphysMate: "Мат Морфи", operaMate: "Мат оперы", pillsburysMate: "Мат Пильсбери",
      vukovicMate: "Мат Вуковича", swallowstailMate: "Мат «ласточкин хвост»", triangleMate: "Мат треугольником", epauletteMate: "Мат эполетами",
      blindSwineMate: "Мат двумя ладьями", cornerMate: "Угловой мат",
      deflection: "Отвлечение", attraction: "Завлечение", clearance: "Освобождение линии", interference: "Перекрытие",
      xRayAttack: "Рентген", sacrifice: "Жертва", quietMove: "Тихий ход", intermezzo: "Промежуточный ход",
      capturingDefender: "Уничтожение защитника", promotion: "Превращение пешки", zugzwang: "Цугцванг", defensiveMove: "Защитный ход",
      attackingF2F7: "Атака на f2/f7", exposedKing: "Открытый король", kingsideAttack: "Атака на королевском фланге",
      queensideAttack: "Атака на ферзевом фланге", advancedPawn: "Проходная пешка", enPassant: "Взятие на проходе", castling: "Рокировка"
    };
    // Короткие подсказки по главной теме задачи (по кнопке «Подсказка»)
    const T_HINTS = {
      mate: "Ищите шах, после которого королю некуда уйти и нечем закрыться.",
      fork: "Найдите ход, после которого одна фигура нападает сразу на две.",
      pin: "Одна из фигур соперника связана: она не может двигаться, не подставив более ценную. Атакуйте её.",
      skewer: "Атакуйте ценную фигуру так, чтобы после её ухода вы забрали ту, что стоит за ней.",
      discoveredAttack: "Уберите свою фигуру с линии — за ней откроется удар другой фигуры.",
      hangingPiece: "У соперника есть фигура без защиты или в ловушке. Найдите, как её забрать.",
      other: "Проверьте все шахи, взятия и угрозы: какой из них выигрывает материал или приводит к мату?"
    };

    // Запасные задачи на случай, если puzzles.json не загрузился
    const FALLBACK_PUZZLES = [
      { i: "demo1", d: 1, r: 500, t: "mateIn1 backRankMate", f: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", m: "d1d8" },
      { i: "demo2", d: 1, r: 550, t: "mateIn1", f: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", m: "h5f7" },
      { i: "demo3", d: 1, r: 650, t: "mateIn1 smotheredMate", f: "6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1", m: "e5f7" },
      { i: "demo4", d: 1, r: 750, t: "fork", f: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", m: "b5c7" },
      { i: "demo5", d: 1, r: 850, t: "skewer", f: "r7/8/8/k7/8/8/8/1R4K1 w - - 0 1", m: "b1a1" }
    ];

/*DATA-END*/

/*ENGINE-START*/
    /* ============================================================
       ДВИЖОК ХОДОВ (без chess.js)
       Он знает, как ходят фигуры, и умеет читать запись ходов
       вроде "Nf3", "exd4", "O-O", "Qxf7#". Менять ничего не нужно.
       Клетки нумеруются 0..63: a1 = 0, h1 = 7, a8 = 56, h8 = 63.
       ============================================================ */
    const FILES = "abcdefgh";
    const KN = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
    const KG = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    const DIAG = [[1,1],[1,-1],[-1,1],[-1,-1]];
    const ORTH = [[1,0],[-1,0],[0,1],[0,-1]];

    function onBoard(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }
    function sqIdx(name) { return (name.charCodeAt(1) - 49) * 8 + (name.charCodeAt(0) - 97); }

    // Начальная позиция
    function startState() {
      const b = new Array(64).fill(null);
      const back = ["R","N","B","Q","K","B","N","R"];
      for (let f = 0; f < 8; f++) {
        b[f] = "w" + back[f];  b[8 + f] = "wP";
        b[48 + f] = "bP";      b[56 + f] = "b" + back[f];
      }
      return { b, turn: "w", castle: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1, last: null };
    }

    // Бьёт ли сторона `by` ("w" или "b") клетку sq?
    function isAttacked(b, sq, by) {
      const f = sq % 8, r = Math.floor(sq / 8);
      const pr = by === "w" ? r - 1 : r + 1;
      for (const df of [-1, 1]) if (onBoard(f + df, pr) && b[pr * 8 + f + df] === by + "P") return true;
      for (const [df, dr] of KN) if (onBoard(f + df, r + dr) && b[(r + dr) * 8 + f + df] === by + "N") return true;
      for (const [df, dr] of KG) if (onBoard(f + df, r + dr) && b[(r + dr) * 8 + f + df] === by + "K") return true;
      for (const [df, dr] of DIAG) {
        let x = f + df, y = r + dr;
        while (onBoard(x, y)) { const p = b[y * 8 + x]; if (p) { if (p === by + "B" || p === by + "Q") return true; break; } x += df; y += dr; }
      }
      for (const [df, dr] of ORTH) {
        let x = f + df, y = r + dr;
        while (onBoard(x, y)) { const p = b[y * 8 + x]; if (p) { if (p === by + "R" || p === by + "Q") return true; break; } x += df; y += dr; }
      }
      return false;
    }

    // Все ходы фигуры с клетки `from` (пока без проверки, что король остаётся под защитой)
    function pseudoMoves(st, from) {
      const b = st.b, p = b[from], col = p[0], t = p[1];
      const f = from % 8, r = Math.floor(from / 8), out = [];
      const enemy = col === "w" ? "b" : "w";
      const push = (to, extra) => out.push(Object.assign({ from, to }, extra || {}));

      if (t === "P") {
        const dir = col === "w" ? 1 : -1, startR = col === "w" ? 1 : 6, promoR = col === "w" ? 7 : 0;
        const r1 = r + dir;
        if (onBoard(f, r1) && !b[r1 * 8 + f]) {
          push(r1 * 8 + f, { promo: r1 === promoR });
          if (r === startR && !b[(r + 2 * dir) * 8 + f]) push((r + 2 * dir) * 8 + f, { double: true });
        }
        for (const df of [-1, 1]) {
          const x = f + df; if (!onBoard(x, r1)) continue;
          const to = r1 * 8 + x, q = b[to];
          if (q && q[0] === enemy) push(to, { capture: true, promo: r1 === promoR });
          else if (!q && to === st.ep) push(to, { capture: true, ep: true });
        }
      } else if (t === "N" || t === "K") {
        for (const [df, dr] of (t === "N" ? KN : KG)) {
          const x = f + df, y = r + dr; if (!onBoard(x, y)) continue;
          const q = b[y * 8 + x];
          if (!q || q[0] === enemy) push(y * 8 + x, { capture: !!q });
        }
        if (t === "K") {   // рокировка
          const base = col === "w" ? 0 : 56;
          if (from === base + 4 && !isAttacked(b, from, enemy)) {
            if (st.castle[col + "K"] && b[base + 7] === col + "R" && !b[base + 5] && !b[base + 6] &&
                !isAttacked(b, base + 5, enemy) && !isAttacked(b, base + 6, enemy)) push(base + 6, { castle: "K" });
            if (st.castle[col + "Q"] && b[base] === col + "R" && !b[base + 1] && !b[base + 2] && !b[base + 3] &&
                !isAttacked(b, base + 3, enemy) && !isAttacked(b, base + 2, enemy)) push(base + 2, { castle: "Q" });
          }
        }
      } else {            // слон, ладья, ферзь
        const dirs = t === "B" ? DIAG : t === "R" ? ORTH : DIAG.concat(ORTH);
        for (const [df, dr] of dirs) {
          let x = f + df, y = r + dr;
          while (onBoard(x, y)) {
            const q = b[y * 8 + x];
            if (!q) push(y * 8 + x);
            else { if (q[0] === enemy) push(y * 8 + x, { capture: true }); break; }
            x += df; y += dr;
          }
        }
      }
      return out;
    }

    // Сделать ход и вернуть НОВУЮ позицию (старая не меняется — поэтому «Назад» работает мгновенно)
    function applyMove(st, m) {
      const b = st.b.slice(), p = b[m.from], col = p[0];
      b[m.to] = p; b[m.from] = null;
      if (m.ep) b[m.to + (col === "w" ? -8 : 8)] = null;
      if (m.castle) {
        const base = col === "w" ? 0 : 56;
        if (m.castle === "K") { b[base + 5] = b[base + 7]; b[base + 7] = null; }
        else { b[base + 3] = b[base]; b[base] = null; }
      }
      if (m.promo) b[m.to] = col + (m.promoTo || "Q");
      const castle = Object.assign({}, st.castle);
      if (p[1] === "K") { castle[col + "K"] = false; castle[col + "Q"] = false; }
      if (m.from === 0 || m.to === 0) castle.wQ = false;
      if (m.from === 7 || m.to === 7) castle.wK = false;
      if (m.from === 56 || m.to === 56) castle.bQ = false;
      if (m.from === 63 || m.to === 63) castle.bK = false;
      return { b, turn: col === "w" ? "b" : "w", castle, ep: m.double ? (m.from + m.to) / 2 : -1, last: { from: m.from, to: m.to } };
    }

    function kingSq(b, col) { return b.indexOf(col + "K"); }
    function inCheck(st) { return isAttacked(st.b, kingSq(st.b, st.turn), st.turn === "w" ? "b" : "w"); }

    // Только настоящие (разрешённые правилами) ходы стороны, которая ходит
    function legalMoves(st) {
      const col = st.turn, enemy = col === "w" ? "b" : "w", out = [];
      for (let i = 0; i < 64; i++) {
        const p = st.b[i]; if (!p || p[0] !== col) continue;
        for (const m of pseudoMoves(st, i)) {
          const ns = applyMove(st, m);
          if (!isAttacked(ns.b, kingSq(ns.b, col), enemy)) out.push(m);
        }
      }
      return out;
    }

    // Читаем запись хода (например "Nxe5!" или "Qxf7#") и находим подходящие ходы
    function candidates(st, san) {
      const clean = san.replace(/[+#!?]/g, "");
      const legal = legalMoves(st);
      if (clean === "O-O" || clean === "O-O-O") return legal.filter(m => m.castle === (clean === "O-O" ? "K" : "Q"));
      const mt = clean.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?$/);
      if (!mt) return [];
      const piece = mt[1] || "P", to = sqIdx(mt[5]);
      return legal.filter(m => {
        const p = st.b[m.from];
        if (p[1] !== piece || m.to !== to) return false;
        if (mt[2] && m.from % 8 !== mt[2].charCodeAt(0) - 97) return false;
        if (mt[3] && Math.floor(m.from / 8) !== mt[3].charCodeAt(0) - 49) return false;
        if (piece === "P" && !!mt[4] !== !!m.capture) return false;
        return true;
      });
    }

    // Читаем позицию из записи FEN (так записываются шахматные позиции, например "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1")
    function parseFEN(fen) {
      const parts = fen.trim().split(/\s+/), b = new Array(64).fill(null), rows = parts[0].split("/");
      for (let i = 0; i < 8; i++) {
        let f = 0; const r = 7 - i;
        for (const ch of rows[i]) {
          if (/\d/.test(ch)) f += +ch;
          else { b[r * 8 + f] = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase(); f++; }
        }
      }
      const cs = parts[2] || "-";
      return { b, turn: (parts[1] || "w") === "b" ? "b" : "w",
        castle: { wK: cs.includes("K"), wQ: cs.includes("Q"), bK: cs.includes("k"), bQ: cs.includes("q") },
        ep: parts[3] && parts[3] !== "-" ? sqIdx(parts[3]) : -1, last: null };
    }
/*ENGINE-END*/

/*UI-START*/
    /* ============================================================
       ФИГУРЫ — ВЕКТОРНЫЕ SVG, НАРИСОВАННЫЕ ПРЯМО В КОДЕ
       Здесь живут формы фигур. body — силуэт, detail — тонкие линии.
       Цвета (белые/чёрные фигуры) задаёт функция pieceSVG ниже.
       ============================================================ */
    const BASE = '<rect x="11" y="35" width="23" height="4" rx="1.6"/>';
    const ART = {
      P: { body: '<path d="M20 15h5l.9 7h-6.8z"/><circle cx="22.5" cy="11" r="5"/><path d="M17 22h11l-1.2 3c3.6 2.4 5.4 5.6 5.4 10H12.8c0-4.4 1.8-7.6 5.4-10z"/>' + BASE,
           detail: '' },
      R: { body: '<path d="M13 13h4.2v3h3.4v-3h4.8v3h3.4v-3H32v7l-3.2 2.5V31l3.2 2.5V36H13v-2.5L16.2 31V22.5L13 20z"/>' + BASE,
           detail: '<path d="M16.2 22.5h12.6M16.2 31h12.6"/>' },
      N: { body: '<path d="M13 35c-.3-6 1.6-10.5 5.4-14l.6-.6c1-1 .8-1.9-.3-2.2l-2 .9c-1.2.6-2.6.1-3.2-1.1l-.4-.8 4.6-5.2.3-2.7 2.5 1.7c.9-1 1.8-2 2.6-3 .8 1.2 1.2 2.4 1.5 3.4C31 11.8 33.6 18.5 33.2 26c-.2 3.4-.7 6-.8 9z"/>' + BASE,
           detail: '<path d="M25.5 12.5c3.4 2.6 5.4 7.4 5.4 13"/><circle cx="21.2" cy="14.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="18.2" r=".8" fill="currentColor" stroke="none"/>' },
      B: { body: '<circle cx="22.5" cy="8.3" r="2.6"/><path d="M22.5 10.5c5.6 3.4 7.4 8.6 4.6 12.6 1.2.8 2 2 2 3.4H15.9c0-1.4.8-2.6 2-3.4-2.8-4-1-9.2 4.6-12.6z"/><path d="M17.5 26.5h10c0 4 1.4 5.4 3.7 8.5H13.8c2.3-3.1 3.7-4.5 3.7-8.5z"/>' + BASE,
           detail: '<path d="M22.5 13v6M19.8 16h5.4"/><path d="M16 26.5h13"/>' },
      Q: { body: '<path d="M11.5 15L14.2 29 17 13l2.8 15 2.7-16 2.7 16L28 13l2.8 16 2.7-14L32 34c-5 2-14 2-19 0z"/><circle cx="11.5" cy="13" r="2.2"/><circle cx="17" cy="11" r="2.2"/><circle cx="22.5" cy="10" r="2.2"/><circle cx="28" cy="11" r="2.2"/><circle cx="33.5" cy="13" r="2.2"/>' + BASE,
           detail: '<path d="M14 32.5c5 1.6 12 1.6 17 0"/>' },
      K: { body: '<path d="M21 3h3v3h3v3h-3v4.5h-3V9h-3V6h3z"/><path d="M22.5 14c5.8 0 9.2 3.8 8.6 8.5-.3 2.2-1.6 3.4-3 4.4 2.6 1.6 4.6 4.6 4.1 8.1H12.8c-.5-3.5 1.5-6.5 4.1-8.1-1.4-1-2.7-2.2-3-4.4-.6-4.7 2.8-8.5 8.6-8.5z"/>' + BASE,
           detail: '<path d="M16.2 27.5h12.6"/>' }
    };
    const _pc = {};
    function pieceSVG(code) {
      if (_pc[code]) return _pc[code];
      const white = code[0] === "w", a = ART[code[1]];
      const fill = white ? "#f6f1e6" : "#2e2e2c", line = white ? "#1b1b1b" : "#000", det = white ? "#1b1b1b" : "#d9d9d4";
      // Сначала рисуем толстый контур, потом заливку поверх — получается цельный силуэт
      _pc[code] = '<svg viewBox="0 0 45 45" class="pc" aria-hidden="true">' +
        '<g fill="' + line + '" stroke="' + line + '" stroke-width="3" stroke-linejoin="round">' + a.body + '</g>' +
        '<g fill="' + fill + '">' + a.body + '</g>' +
        '<g color="' + det + '" fill="none" stroke="' + det + '" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' + a.detail + '</g></svg>';
      return _pc[code];
    }
    // Крупные картинки для логотипа и фона (одноцветные)
    /* ============================================================
       ФИГУРЫ КАК НА LICHESS
       Это набор «cburnett» (стоит на Lichess по умолчанию). Картинки
       берутся с Wikimedia Commons. Если они не загрузились (нет
       интернета, Telegram или «Файлы» блокируют ссылки) — сайт
       автоматически показывает запасные фигуры, нарисованные кодом.
       ============================================================ */
    let useLichess = false;
    function lichessUrl(code) {
      return "https://commons.wikimedia.org/wiki/Special:FilePath/Chess_" + code[1].toLowerCase() + (code[0] === "w" ? "l" : "d") + "t45.svg";
    }
    // Что вставлять в клетку: картинка Lichess или запасной рисунок
    function pieceHTML(code) {
      return useLichess ? '<img class="pc" draggable="false" alt="" src="' + lichessUrl(code) + '">' : pieceSVG(code);
    }
    // Проверяем в фоне, грузятся ли фигуры Lichess; если да — переключаемся на них
    function probeLichess() {
      try {
        const img = new Image();
        img.onload = () => { useLichess = true; drawBoard(); drawTaskBoard(); };
        img.src = lichessUrl("wK");
      } catch (e) {}
    }

    function fillSvg(id, code) { const el = document.getElementById(id); if (el) el.innerHTML = pieceSVG(code).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""); }

    /* ============================================================
       ЛОГИКА СТРАНИЦЫ (обычно менять ничего не нужно)
       ============================================================ */
    const $ = (id) => document.getElementById(id);

    let catIdx = 0;        // номер выбранного раздела в CATEGORIES
    let side = "white";    // выбранная сторона: "white" или "black"
    let chIdx = 0;         // номер выбранной главы внутри урока
    let current = 0;       // номер выбранного урока
    let step = 0;          // сколько ходов уже сыграно
    let states = [];       // позиции после каждого хода (states[0] — начальная)
    let lessonError = -1;  // номер хода с ошибкой в записи (если есть)
    // Режим тренировки («Отработать дебют»): вы повторяете ходы за свой цвет, соперник отвечает сам
    const TR = { on: false, i: 0, sel: -1, miss: 0, hints: 0, hint: [], wrong: -1, busy: false, done: false, timer: 0, label: "", text: "" };

    function lessonsOfSide() { return CATEGORIES[catIdx].lessons.filter(l => l.side === side); }
    function lesson() { return lessonsOfSide()[current]; }
    // Главы урока. Если у урока нет chapters — это одна «глава» из его intro и moves.
    function chaptersOf(l) { return (l.chapters && l.chapters.length) ? l.chapters : [{ title: "", intro: l.intro || "", moves: l.moves || [] }]; }
    function chapter() { const l = lesson(); return l ? (chaptersOf(l)[chIdx] || null) : null; }

    // ---------- Звук хода ----------
    // Файл move.mp3 должен лежать РЯДОМ с index.html (в одной папке).
    // Если файла нет — сайт просто работает без звука.
    const moveSound = new Audio('move.mp3');
    function playMove() {
      try {
        moveSound.currentTime = 0;
        const pr = moveSound.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) {}
    }

    // ---------- Панель выбора: Раздел / Сторона / Урок (три выпадающих списка) ----------
    function fillSelect(id, items, value, disabledText) {
      const sel = $(id); sel.innerHTML = "";
      if (!items.length) { const o = document.createElement("option"); o.textContent = disabledText || "—"; sel.appendChild(o); sel.disabled = true; return sel; }
      sel.disabled = false;
      items.forEach(([v, label]) => { const o = document.createElement("option"); o.value = v; o.textContent = label; sel.appendChild(o); });
      sel.value = String(value);
      return sel;
    }
    function buildCatTabs() {
      fillSelect("sel-cat", CATEGORIES.map((c, i) => [i, c.name]), catIdx).onchange = e => { catIdx = +e.target.value; selectLesson(0); };
    }
    function buildSideTabs() {
      fillSelect("sel-side", [["white", "За белых"], ["black", "За чёрных"]], side).onchange = e => { side = e.target.value; selectLesson(0); };
    }
    function buildTabs() {
      fillSelect("sel-lesson", lessonsOfSide().map((l, i) => [i, l.title]), current, "Пока нет уроков").onchange = e => selectLesson(+e.target.value);
    }

    // ---------- Вкладки глав ----------
    function buildChapterTabs() {
      const box = $("chapters"); box.innerHTML = "";
      const l = lesson(), chs = l ? chaptersOf(l) : [];
      box.style.display = chs.length > 1 ? "flex" : "none";
      chs.forEach((c, i) => {
        const b = document.createElement("button");
        b.className = "tab chap" + (i === chIdx ? " active" : "") + ((c.moves || []).length ? "" : " empty");
        b.textContent = "Глава " + (i + 1) + (c.title ? " · " + c.title : "");
        b.onclick = () => { chIdx = i; loadChapter(); };
        box.appendChild(b);
      });
    }

    // ---------- Выбор урока ----------
    function selectLesson(i) {
      current = i; chIdx = 0;
      buildTabs();
      loadChapter();
    }

    // ---------- Загрузка главы: заранее считаем все позиции ----------
    function loadChapter() {
      stopTraining();
      step = 0; lessonError = -1;
      buildChapterTabs();
      const l = lesson(), c = chapter(), moves = c ? (c.moves || []) : [];
      states = [startState()];
      for (let k = 0; k < moves.length; k++) {
        const cand = candidates(states[k], moves[k].san);
        if (!cand.length) { lessonError = k; console.error("Неверный ход в массиве:", moves[k].san, "(урок:", l.title + ", глава " + (chIdx + 1) + ", ход №" + (k + 1) + ")"); break; }
        states.push(applyMove(states[k], cand[0]));
      }
      render();
    }

    // ---------- Рисуем доску (CSS Grid 8×8) ----------
    function drawBoard() {
      const st = TR.on ? states[TR.i] : states[step], box = $("board"), flip = side === "black";
      const chk = inCheck(st) ? kingSq(st.b, st.turn) : -1;
      const legal = TR.on && TR.sel >= 0 && !TR.busy && !TR.done ? legalMoves(st).filter(m => m.from === TR.sel) : [];
      const tgt = {}; legal.forEach(m => tgt[m.to] = 1);
      box.classList.toggle("train", TR.on);
      let html = "";
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const r = flip ? row : 7 - row, f = flip ? 7 - col : col, idx = r * 8 + f;
          let cls = "sq " + ((r + f) % 2 === 0 ? "dark" : "light");
          // Подсветка последнего хода: клетка «откуда» и клетка «куда»
          if (st.last && (idx === st.last.from || idx === st.last.to)) cls += " hl";
          if (st.last && idx === st.last.to) cls += " moved";
          if (idx === chk) cls += " chk";
          if (TR.on) {
            if (idx === TR.sel) cls += " sel";
            if (tgt[idx]) cls += " tgt" + (st.b[idx] ? " cap" : "");
            if (idx === TR.wrong) cls += " wrong";
            if (TR.hint.indexOf(idx) >= 0) cls += " hint";
          }
          html += '<div class="' + cls + '" data-i="' + idx + '">' + (st.b[idx] ? pieceHTML(st.b[idx]) : "") +
            (row === 7 ? '<span class="coord f">' + FILES[f] + '</span>' : "") +
            (col === 7 ? '<span class="coord r">' + (r + 1) + '</span>' : "") + '</div>';
        }
      }
      box.innerHTML = html;
    }

    // ---------- Тексты, счётчик, итог, кнопки ----------
    function canTrain() { const c = chapter(); return !!c && (c.moves || []).length > 0 && lessonError < 0; }
    function setProgress(done, total, extra) {
      $("progress").textContent = "Ход " + done + " из " + total + (extra || "");
      $("prog-fill").style.width = (total ? Math.round(done / total * 100) : 0) + "%";
    }
    function showSummary(show, l, c) {
      const box = $("summary"), raw = ((c && c.summary) || (l && l.summary) || "").replace(/^\s*Итог:\s*/i, "");
      if (show && raw) { box.innerHTML = "<b>Итог:</b> "; box.appendChild(document.createTextNode(raw)); box.hidden = false; }
      else box.hidden = true;
    }
    function render() {
      const l = lesson();
      if (!l) {
        $("trap-title").textContent = "Скоро здесь появятся уроки";
        $("chapter-name").textContent = "";
        $("trap-desc").textContent = ""; $("move-label").textContent = "";
        $("move-text").textContent = "В этом разделе пока нет уроков для выбранной стороны.";
        $("progress").textContent = ""; $("prog-fill").style.width = "0"; $("moves-list").textContent = ""; showSummary(false);
        $("btn-back").disabled = true; $("btn-next").disabled = true; $("btn-train").disabled = true;
        $("explain").classList.remove("training");
        drawBoard(); return;
      }
      const c = chapter(), moves = c.moves || [], multi = chaptersOf(l).length > 1;
      $("trap-title").textContent = l.title;
      $("chapter-name").textContent = multi ? "Глава " + (chIdx + 1) + (c.title ? " · " + c.title : "") : "";
      $("trap-desc").textContent = l.desc;
      $("explain").classList.toggle("training", TR.on);
      $("btn-train").disabled = !canTrain();
      $("btn-train").textContent = TR.on ? "Выйти из тренировки" : "Отработать дебют";
      $("btn-train").classList.toggle("on", TR.on);
      const nextBtn = $("btn-next");
      if (TR.on) {                                    // ---- режим тренировки ----
        $("move-label").textContent = TR.label;
        $("move-text").textContent = TR.text;
        setProgress(TR.i, moves.length, " · тренировка");
        let list = "";
        for (let i = 0; i < TR.i; i++) { if (i % 2 === 0) list += (i / 2 + 1) + ". "; list += moves[i].san + " "; }
        $("moves-list").textContent = list;
        showSummary(TR.done, l, c);
        $("btn-back").disabled = true; nextBtn.disabled = true;
        nextBtn.textContent = "Следующий ход →"; nextBtn.classList.remove("btn-next-train");
        drawBoard(); return;
      }
      if (step === 0) {
        $("move-label").textContent = moves.length ? "Начало" : "Скоро";
        $("move-text").textContent = c.intro || (moves.length ? "Нажмите «Следующий ход», чтобы начать." : "Эта глава скоро появится.");
      } else {
        const m = moves[step - 1], num = Math.ceil(step / 2);
        $("move-label").textContent = "Ход " + num + (step % 2 === 1 ? "." : "...") + " " + m.san.replace(/[!?]+$/, "");
        $("move-text").textContent = m.text;
      }
      const playable = lessonError >= 0 ? lessonError : moves.length;
      setProgress(step, moves.length, lessonError >= 0 ? " — ошибка в записи хода №" + (lessonError + 1) : "");
      const atEnd = moves.length > 0 && lessonError < 0 && step >= moves.length;
      showSummary(atEnd, l, c);
      let list = "";
      for (let i = 0; i < step; i++) { if (i % 2 === 0) list += (i / 2 + 1) + ". "; list += moves[i].san + " "; }
      $("moves-list").textContent = list;
      $("btn-back").disabled = step === 0;
      // На последнем ходу кнопка «Следующий ход» превращается в запуск тренировки
      nextBtn.textContent = atEnd ? "Отработать дебют →" : "Следующий ход →";
      nextBtn.classList.toggle("btn-next-train", atEnd);
      nextBtn.disabled = atEnd ? false : step >= playable;
      drawBoard();
    }

    function nextMove() {
      const l = lesson(); if (!l || TR.on) return;
      if (canTrain() && step >= states.length - 1) { startTraining(); return; }   // конец урока → тренировка
      if (step >= states.length - 1) return;
      step++; playMove(); render();
    }
    function prevMove() { if (TR.on || step === 0) return; step--; playMove(); render(); }
    function resetBoard() { if (TR.on) { startTraining(); return; } step = 0; render(); }

    // ---------- Режим тренировки: «Отработать дебют» ----------
    // Пользователь играет за сторону урока (lesson.side), ходы соперника доска делает сама.
    function trMine(i) { return (i % 2 === 0) === (lesson().side === "white"); }   // i-й полуход — ваш?
    function stopTraining() { clearTimeout(TR.timer); TR.on = false; TR.busy = false; TR.done = false; TR.sel = -1; TR.hint = []; TR.wrong = -1; }
    function startTraining() {
      if (!canTrain()) return;
      stopTraining();
      TR.on = true; TR.i = 0; TR.miss = 0; TR.hints = 0;
      TR.label = "Тренировка";
      TR.text = "Вы играете " + (lesson().side === "white" ? "белыми" : "чёрными") + ". Повторите ходы по памяти: нажмите на фигуру, затем на клетку." +
        (trMine(0) ? "" : " Белые ходят первыми — смотрите, что они сыграют.");
      render(); trOpp();
    }
    function trFinish(lastText) {
      TR.done = true; TR.busy = false; TR.sel = -1; TR.hint = []; TR.label = "Дебют пройден!";
      TR.text = (lastText ? lastText + " " : "") + (TR.hints === 0
        ? "Отлично — все ходы сыграны по памяти без подсказок."
        : "Вы дошли до конца. Нажмите «Сбросить» и попробуйте ещё раз — уже без подсказок.");
      render();
    }
    // Ход соперника (если сейчас не ваша очередь)
    function trOpp() {
      clearTimeout(TR.timer);
      const moves = chapter().moves;
      if (!TR.on || TR.done) return;
      if (TR.i >= moves.length) { trFinish(); return; }
      if (trMine(TR.i)) { TR.busy = false; render(); return; }
      TR.busy = true; render();
      TR.timer = setTimeout(() => {
        const mv = moves[TR.i]; TR.i++; playMove();
        if (TR.i >= moves.length) { trFinish(mv.text); return; }
        TR.busy = false; TR.label = "Соперник сыграл " + mv.san.replace(/[!?]+$/, ""); TR.text = mv.text + " Теперь ваш ход."; render();
      }, 650);
    }
    function trClick(idx) {
      if (!TR.on || TR.busy || TR.done) return;
      const st = states[TR.i], p = st.b[idx];
      if (TR.sel >= 0) {
        const m = legalMoves(st).find(x => x.from === TR.sel && x.to === idx);
        if (m) { trTry(m); return; }
      }
      TR.sel = p && p[0] === st.turn ? idx : -1;
      drawBoard();
    }
    function trTry(m) {
      const moves = chapter().moves, exp = candidates(states[TR.i], moves[TR.i].san)[0];
      TR.sel = -1;
      if (m.from === exp.from && m.to === exp.to) {          // верный ход
        const mv = moves[TR.i]; TR.i++; TR.miss = 0; TR.hint = []; TR.wrong = -1; playMove();
        if (TR.i >= moves.length) { trFinish(mv.text); return; }
        TR.label = "Верно!"; TR.text = mv.text; render(); trOpp();
        return;
      }
      TR.miss++;                                             // неверный ход — мягкая подсказка и ещё попытка
      TR.wrong = m.to; TR.label = "Не совсем";
      if (TR.miss === 1) TR.text = "Это не тот ход из урока. Подумайте ещё и попробуйте снова.";
      else if (TR.miss === 2) { TR.hints++; TR.hint = [exp.from]; TR.text = "Подсказка: ходить нужно подсвеченной фигурой. Куда она должна пойти?"; }
      else { TR.hint = [exp.from, exp.to]; TR.text = "Подсказка: подсвечены фигура и клетка, куда её нужно поставить."; }
      render();
      setTimeout(() => { TR.wrong = -1; if (TR.on && !TR.done) drawBoard(); }, 600);
    }

    // ---------- Все разделы идут друг за другом; меню прокручивает и подсвечивает ----------
    function initSections() {
      const sections = Array.from(document.querySelectorAll('section.section'));
      const links = document.querySelectorAll('#nav a[data-t]');
      function mark() {
        let id = sections[0].id;
        sections.forEach(s => { if (s.getBoundingClientRect().top <= window.innerHeight * 0.35) id = s.id; });
        links.forEach(a => a.classList.toggle('active', a.dataset.t === id));
      }
      window.addEventListener('scroll', mark, { passive: true });
      window.addEventListener('resize', mark);
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
      mark();
      anStartAnalysis(window.__chessBridge.stateToFen(AN.states[AN.step]));
    }



    // ---------- ЗАДАЧИ: логика ----------
    const rnd = n => Math.floor(Math.random() * n);

    let tPuzzles = [];                 // база задач (из puzzles.json или запасная)
    let tDbNote = "";                  // пояснение, если база не загрузилась
    let tLoading = true;               // идёт загрузка базы
    let tThemeIdx = 1, tLevel = "easy";   // выбранные тема и сложность (новичкам — сначала лёгкие)
    const tSeen = new Set();           // задачи, которые уже показывали (в этой сессии)
    const tSolvedIds = new Set();      // решённые задачи (в этой сессии)
    const tTaint = new Set();         // задачи, в которых были ошибки или показали решение (в серию не идут)
    let tSolvedCount = 0, tStreak = 0, tBest = 0;
    let tOpened = false;              // доска задач скрыта, пока не выбрана тема или сложность

    let tCur = null, tMoves = [], tIdx = 0, tHist = [], tStartNum = 1;
    let tst = null, tPlayer = "w", tFlip = false, tsel = -1, tDone = false, tBusy = false;
    let tMistakes = 0, tHintStep = 0, tHintSq = [], tFlash = -1, tMoved = -1, tPromoMove = null;
    let tToken = 0, tBad = 0, tShowArmed = false, tShowTimer = 0;

    function setTMsg(text, kind) { const el = $("t-msg"); el.textContent = text; el.className = "tmsg" + (kind ? " " + kind : ""); }
    function tIsMate(st) { return inCheck(st) && legalMoves(st).length === 0; }
    function tUci(m) {
      return FILES[m.from % 8] + (Math.floor(m.from / 8) + 1) + FILES[m.to % 8] + (Math.floor(m.to / 8) + 1) + (m.promo ? (m.promoTo || "Q").toLowerCase() : "");
    }

    // Запись хода в виде SAN (Nf3, exd5, O-O, e8=Q+, Qxf7#) — для списка ходов справа
    function tSan(st, m) {
      const p = st.b[m.from][1], ns = applyMove(st, m);
      const mark = tIsMate(ns) ? "#" : inCheck(ns) ? "+" : "";
      if (m.castle) return (m.castle === "K" ? "O-O" : "O-O-O") + mark;
      const to = FILES[m.to % 8] + (Math.floor(m.to / 8) + 1), cap = !!st.b[m.to] || !!m.ep;
      if (p === "P") return (cap ? FILES[m.from % 8] + "x" : "") + to + (m.promo ? "=" + (m.promoTo || "Q") : "") + mark;
      const same = legalMoves(st).filter(x => x.to === m.to && x.from !== m.from && st.b[x.from] === st.b[m.from]);
      let dis = "";
      if (same.length) {
        const sameFile = same.some(x => x.from % 8 === m.from % 8), sameRank = same.some(x => Math.floor(x.from / 8) === Math.floor(m.from / 8));
        dis = !sameFile ? FILES[m.from % 8] : !sameRank ? String(Math.floor(m.from / 8) + 1) : FILES[m.from % 8] + (Math.floor(m.from / 8) + 1);
      }
      return p + dis + (cap ? "x" : "") + to + mark;
    }

    // ---------- Подготовка базы ----------
    // Приводим задачи к одному виду. Названия полей берём из файла: i, f, m, r, t
    // (на случай «обычного» формата Lichess — PuzzleId, FEN, Moves, Rating, Themes — тоже понимаем).
    function tNormalize(raw) {
      const out = [];
      (raw || []).forEach(o => {
        if (!o) return;
        const f = o.f || o.FEN || o.fen, mv = o.m || o.Moves || o.moves;
        if (!f || !mv) return;
        const th = o.t || o.Themes || o.themes || "";
        const t = Array.isArray(th) ? th.join(" ") : String(th);
        out.push({
          i: String(o.i || o.PuzzleId || o.id || ("p" + out.length)), f: String(f),
          m: Array.isArray(mv) ? mv.join(" ") : String(mv),
          r: +(o.r || o.Rating || o.rating) || 0, t, tags: t.split(/\s+/).filter(Boolean), d: o.d ? 1 : 0
        });
      });
      return out;
    }
    function tPool(themeIdx, level) {
      const th = T_THEMES[themeIdx];
      return tPuzzles.filter(p => (!th.tags || th.tags.some(g => p.tags.indexOf(g) >= 0)) && (level === "any" || tLevelOf(p.r) === level));
    }
    // Названия тем задачи по-русски: сначала выбранная тема, затем остальные по важности (не больше двух)
    function tThemeNames(p) {
      const sel = T_THEMES[tThemeIdx].tags || [];
      const present = Object.keys(T_TAG_RU).filter(k => p.tags.indexOf(k) >= 0);
      const list = present.filter(k => sel.indexOf(k) >= 0).concat(present.filter(k => sel.indexOf(k) < 0));
      const names = [];
      list.forEach(k => { if (names.indexOf(T_TAG_RU[k]) < 0) names.push(T_TAG_RU[k]); });
      return names.length ? names.slice(0, 2).join(" · ") : "Тактика";
    }
    function tThemeHint(p) {
      const key = Object.keys(T_TAG_RU).filter(k => p.tags.indexOf(k) >= 0)[0] || "";
      const sel = T_THEMES[tThemeIdx].tags || [];
      const main = sel.filter(k => p.tags.indexOf(k) >= 0)[0] || key;
      return /^mateIn/.test(main) || /Mate$/.test(main) ? T_HINTS.mate : (T_HINTS[main] || T_HINTS.other);
    }

    // Выбор следующей задачи: не повторяем текущую, сначала — ещё не показанные, потом — нерешённые
    function tPickPuzzle() {
      let note = "", pool = tPool(tThemeIdx, tLevel);
      if (!pool.length && tLevel !== "any") { pool = tPool(tThemeIdx, "any"); note = "Задач такой сложности в этой теме нет — показана другая сложность."; }
      if (!pool.length) { pool = tPool(0, "any"); note = "В этой теме задач нет — показана случайная."; }
      if (!pool.length) return null;
      const curId = tCur ? tCur.i : "", others = pool.filter(p => p.i !== curId);
      let c = others.filter(p => !tSeen.has(p.i));
      if (!c.length) c = others.filter(p => !tSolvedIds.has(p.i));
      if (!c.length && others.length) { c = others; note = note || "Вы решили все задачи этой подборки — начинаем сначала."; }
      if (!c.length) c = pool;
      return { p: c[rnd(c.length)], note };
    }

    // ---------- Фильтры (темы и сложность) ----------
    function tBuildFilters() {
      const themeIcons = { "Все темы": "♟", "Мат в 1 ход": "⚡", "Мат в 2 хода": "⚡", "Мат в 3 хода": "⚡", "Вилка / Двойной удар": "♞", "Связка": "♝", "Сквозной удар (копьё)": "♜", "Открытое нападение": "⚔️", "Выигрыш фигуры": "♛" };
      $("tgroups").innerHTML = T_THEMES.map((g, i) => '<button class="tgroup' + (tOpened && i === tThemeIdx ? " active" : "") + '" data-i="' + i + '"><span class="theme-icon">' + (themeIcons[g.name] || "♟") + '</span>' + g.name + '</button>').join("");
      $("tgroups").querySelectorAll(".tgroup").forEach(b => b.onclick = () => { tThemeIdx = +b.dataset.i; tOpen(); });
      const levelDots = { easy: "easy", mid: "mid", hard: "hard", any: "any" };
      $("tlevels").innerHTML = T_LEVELS.map(l => '<button class="tgroup' + (tOpened && l[0] === tLevel ? " active" : "") + '" data-k="' + l[0] + '"><span class="level-dot ' + l[0] + '"></span>' + l[1] + '</button>').join("");
      $("tlevels").querySelectorAll(".tgroup").forEach(b => b.onclick = () => { tLevel = b.dataset.k; tOpen(); });
      $("tinfo").textContent = T_THEMES[tThemeIdx].info + (tDbNote ? " " + tDbNote : "");
    }
    function tOpen() {
      const first = !tOpened;
      tOpened = true;
      $("tplay").hidden = false; $("t-pick").hidden = true;
      tBuildFilters(); tNext();
      if (first) $("tplay").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    function tStatsDraw() {
      $("t-solved").textContent = tSolvedCount;
      $("t-streak").textContent = tStreak;
      $("t-best").textContent = tBest > 0 ? "рекорд " + tBest : "";
    }

    // ---------- Список ходов (нотация) ----------
    function tPushHist(m) {                  // вызывать ДО того, как ход применён к tst
      const col = tst.turn, prev = tHist[tHist.length - 1];
      const num = !prev ? tStartNum : (col === "w" ? prev.num + 1 : prev.num);
      tHist.push({ san: tSan(tst, m), col, num, mine: col === tPlayer });
    }
    function tFormat(list) {                 // список ходов в виде HTML: «38… Ke7 39. d6 cxd6»
      return list.map((e, i) => {
        const no = e.col === "w" ? e.num + ". " : (i === 0 ? e.num + "… " : "");
        return (no ? '<span class="no">' + no + '</span>' : "") + '<span class="' + (e.mine ? "me" : "opp") + '">' + e.san + '</span>';
      }).join(" ");
    }
    function tRenderMoves() {
      const box = $("t-moves");
      box.innerHTML = tHist.length ? tFormat(tHist) : '<span class="no">Ходов пока нет</span>';
      box.scrollTop = box.scrollHeight;
    }

    // ---------- Загрузка задачи ----------
    function tDisarm() { clearTimeout(tShowTimer); tShowArmed = false; const b = $("t-show"); b.textContent = "Показать решение"; b.classList.remove("armed"); }
    function tClosePromo() { tPromoMove = null; const box = $("t-promo"); box.hidden = true; box.innerHTML = ""; }
    function tSetBusyUi() { ["t-hint", "t-reset", "t-show", "t-next"].forEach(id => $(id).disabled = tLoading); }

    // Сыграть k-й ход из списка задачи (в формате «e2e4»). Возвращает false, если такого хода нет в позиции.
    function tApplyUci(k) {
      const u = tMoves[k]; if (!u) return false;
      const from = sqIdx(u.slice(0, 2)), to = sqIdx(u.slice(2, 4));
      const m = legalMoves(tst).find(x => x.from === from && x.to === to);
      if (!m) return false;
      if (m.promo) m.promoTo = (u[4] || "q").toUpperCase();
      tPushHist(m); tst = applyMove(tst, m); tMoved = m.to; tIdx = k + 1; playMove();
      return true;
    }
    function tNext() {
      if (tLoading) return;
      const pick = tPickPuzzle();
      if (pick) tLoadPuzzle(pick.p, pick.note);
    }
    function tBadPuzzle(p) {                 // задача с ошибкой в данных — тихо пропускаем
      console.error("Не удалось прочитать задачу:", p && p.i);
      if (p) tSeen.add(p.i);
      if (++tBad > 20) { setTMsg("Не удалось загрузить задачу. Обновите страницу.", "bad"); return; }
      tNext();
    }
    function tLoadPuzzle(p, note) {
      const token = ++tToken;
      tDisarm(); tClosePromo();
      tCur = p; tMoves = p.m.split(/\s+/).filter(Boolean); tSeen.add(p.i);
      try { tst = parseFEN(p.f); } catch (e) { tBadPuzzle(p); return; }
      tStartNum = parseInt(p.f.split(/\s+/)[5], 10) || 1;
      tHist = []; tIdx = 0; tMistakes = 0; tHintStep = 0; tHintSq = []; tFlash = -1; tMoved = -1; tsel = -1; tDone = false;
      // Lichess: m[0] — ход соперника, решаем за противоположную сторону. У запасных задач (d: 1) соперника нет.
      tPlayer = p.d ? tst.turn : (tst.turn === "w" ? "b" : "w");
      tFlip = tPlayer === "b";
      $("t-goal").innerHTML = '<span class="tdot ' + tPlayer + '"></span>Ваш ход за ' + (tPlayer === "w" ? "белых" : "чёрных");
      $("t-meta").innerHTML = 'Тема: <b>' + tThemeNames(p) + '</b><span class="sep">·</span>Сложность: <b>' +
        T_LEVEL_NAME[tLevelOf(p.r)] + '</b>' + (p.r ? ' <span class="rt">(' + p.r + ')</span>' : '');
      $("t-next").classList.remove("pulse");
      tRenderMoves(); tStatsDraw();
      const ready = "Нажмите на свою фигуру, затем на клетку." + (note ? " " + note : "");
      if (p.d) { tBusy = false; setTMsg(ready, ""); drawTaskBoard(); return; }
      // Подготовительный ход соперника: показываем позицию, через мгновение доска делает ход (клетки «откуда» и «куда» подсвечены)
      tBusy = true; setTMsg("Соперник делает ход…", ""); drawTaskBoard();
      setTimeout(() => {
        if (token !== tToken) return;
        if (!tApplyUci(0)) { tBadPuzzle(p); return; }
        tBusy = false; setTMsg(ready, ""); drawTaskBoard(); tRenderMoves();
      }, 420);
    }

    // ---------- Доска ----------
    function drawTaskBoard() {
      const flip = tFlip, box = $("tboard");
      const legal = tsel >= 0 && !tDone && !tBusy ? legalMoves(tst).filter(m => m.from === tsel) : [];
      const tg2 = {}; legal.forEach(m => tg2[m.to] = 1);
      const chk = inCheck(tst) ? kingSq(tst.b, tst.turn) : -1, last = tst.last;
      let html = "";
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
        const r = flip ? row : 7 - row, f = flip ? 7 - col : col, idx = r * 8 + f;
        let cls = "sq " + ((r + f) % 2 === 0 ? "dark" : "light");
        if (last && (idx === last.from || idx === last.to)) cls += " hl";      // последний ход
        if (idx === tMoved) cls += " moved";
        if (idx === chk) cls += " chk";
        if (idx === tsel) cls += " sel";
        if (tg2[idx]) cls += " tgt" + (tst.b[idx] ? " cap" : "");
        if (idx === tFlash) cls += " wrong";
        if (tHintSq.indexOf(idx) >= 0) cls += " hint";
        html += '<div class="' + cls + '" data-i="' + idx + '">' + (tst.b[idx] ? pieceHTML(tst.b[idx]) : "") +
          (row === 7 ? '<span class="coord f">' + FILES[f] + '</span>' : "") +
          (col === 7 ? '<span class="coord r">' + (r + 1) + '</span>' : "") + '</div>';
      }
      box.innerHTML = html;
      box.querySelectorAll(".sq").forEach(el => el.onclick = () => tClick(+el.dataset.i));
    }

    // ---------- Ходы игрока ----------
    function tClick(idx) {
      if (tLoading || tDone || tBusy || !tCur) return;
      if (tPromoMove) { tClosePromo(); tsel = -1; drawTaskBoard(); return; }
      const p = tst.b[idx];
      if (tsel >= 0) {
        const m = legalMoves(tst).find(x => x.from === tsel && x.to === idx);
        if (m) { if (m.promo) tAskPromo(m); else tTry(m); return; }
      }
      tsel = p && p[0] === tst.turn ? idx : -1;
      drawTaskBoard();
    }
    function tAskPromo(m) {                  // превращение пешки: даём выбрать фигуру
      tPromoMove = m;
      const box = $("t-promo"), names = { Q: "ферзь", R: "ладья", B: "слон", N: "конь" };
      box.innerHTML = '<span>Превратить пешку в:</span>' + ["Q", "R", "B", "N"].map(k =>
        '<button type="button" data-k="' + k + '" aria-label="' + names[k] + '">' + pieceHTML(tPlayer + k) + '</button>').join("");
      box.hidden = false;
      box.querySelectorAll("button").forEach(b => b.onclick = () => { const mv = tPromoMove; tClosePromo(); if (mv) { mv.promoTo = b.dataset.k; tTry(mv); } });
    }
    function tTry(m) {
      const token = tToken;
      let ok = tUci(m) === tMoves[tIdx], alt = false;
      if (!ok && tIsMate(applyMove(tst, m))) { ok = true; alt = true; }     // любой мат тоже считается верным
      tsel = -1;
      if (!ok) {                                                           // ошибка: ход не делаем, серия обнуляется
        tMistakes++; tTaint.add(tCur.i); tStreak = 0; tStatsDraw();
        tFlash = m.to; drawTaskBoard();
        setTMsg("Не то. Попробуйте другой ход — можно нажать «Подсказка».", "bad");
        setTimeout(() => { if (token !== tToken) return; tFlash = -1; if (!tDone) drawTaskBoard(); }, 600);
        return;
      }
      tHintSq = []; tHintStep = 0;
      tPushHist(m); tst = applyMove(tst, m); tMoved = m.to; tIdx = alt ? tMoves.length : tIdx + 1; playMove();
      tRenderMoves();
      if (tIdx >= tMoves.length) { tSolve(alt); return; }
      tBusy = true; setTMsg("Верно! Соперник отвечает…", "ok"); drawTaskBoard();
      setTimeout(() => {
        if (token !== tToken) return;
        tApplyUci(tIdx); tBusy = false;
        setTMsg("Верно! Найдите следующий ход.", "ok"); drawTaskBoard(); tRenderMoves();
      }, 600);
    }
    function tSolve(alt) {
      tDone = true; tBusy = false; tsel = -1; tHintSq = [];
      const id = tCur.i, first = !tSolvedIds.has(id);
      if (first) { tSolvedIds.add(id); tSolvedCount++; }
      if (first && !tTaint.has(id)) { tStreak++; if (tStreak > tBest) tBest = tStreak; }
      tStatsDraw();
      setTMsg((alt ? "Это тоже мат — засчитано! " : "Верно! ") + "Задача решена" + (tMistakes ? ", ошибок: " + tMistakes + "." : " без ошибок!"), "ok");
      drawTaskBoard();
      const nb = $("t-next"); nb.classList.remove("pulse"); void nb.offsetWidth; nb.classList.add("pulse");   // подсвечиваем главную кнопку
    }

    // ---------- Подсказка и решение ----------
    function tHint() {
      if (tLoading || tDone || tBusy || !tCur) return;
      tHintStep++;
      const exp = tMoves[tIdx], from = sqIdx(exp.slice(0, 2)), to = sqIdx(exp.slice(2, 4));
      if (tHintStep === 1) setTMsg("Подсказка: " + tThemeHint(tCur), "");
      else if (tHintStep === 2) { tHintSq = [from]; setTMsg("Ходить нужно подсвеченной фигурой.", ""); drawTaskBoard(); }
      else { tHintSq = [from, to]; setTMsg("Подсвечены фигура и клетка, куда её нужно поставить.", ""); drawTaskBoard(); }
    }
    function tShow() {                       // решение показываем со второго нажатия — чтобы не нажать случайно
      if (tLoading || tDone || tBusy || !tCur) return;
      if (!tShowArmed) {
        tShowArmed = true; const b = $("t-show"); b.textContent = "Нажмите ещё раз, чтобы показать"; b.classList.add("armed");
        tShowTimer = setTimeout(tDisarm, 3000); return;
      }
      tDisarm(); tClosePromo();
      tStreak = 0; tTaint.add(tCur.i); tStatsDraw();
      const token = tToken, h0 = tHist.length;
      tDone = true; tBusy = true; tsel = -1; tHintSq = [];
      setTMsg("Показываю решение…", "");
      const step = () => {
        if (token !== tToken) return;
        if (tIdx >= tMoves.length || !tApplyUci(tIdx)) {
          tBusy = false; drawTaskBoard(); tRenderMoves();
          $("t-msg").innerHTML = "Решение: " + tFormat(tHist.slice(h0)); $("t-msg").className = "tmsg ok";
          return;
        }
        drawTaskBoard(); tRenderMoves();
        setTimeout(step, 750);
      };
      step();
    }

    // ---------- Запуск раздела: грузим puzzles.json ----------
    function tInit() {
      tst = startState(); tFlip = false; tCur = null;
      $("t-goal").textContent = "Загружаем задачи…"; $("t-meta").textContent = "";
      setTMsg("Загружаем базу задач…", ""); tSetBusyUi(); tBuildFilters(); tStatsDraw(); tRenderMoves(); drawTaskBoard();
      $("t-next").onclick = tNext; $("t-hint").onclick = tHint; $("t-show").onclick = tShow;
      $("t-reset").onclick = () => { if (tCur && !tLoading) tLoadPuzzle(tCur); };
      const ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(() => { if (ctl) ctl.abort(); }, 10000);
      let req;
      try { req = fetch(PUZZLES_URL, ctl ? { signal: ctl.signal } : undefined); } catch (e) { req = Promise.reject(e); }
      req.then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(data => {
          const list = tNormalize(Array.isArray(data) ? data : (data && data.puzzles));
          if (!list.length) throw new Error("в файле нет задач");
          tPuzzles = list; tDbNote = "";
        })
        .catch(e => {
          console.warn("puzzles.json не загрузился, используются встроенные задачи:", e);
          tPuzzles = tNormalize(FALLBACK_PUZZLES);
          tDbNote = "Файл puzzles.json не загрузился — показаны встроенные задачи.";
        })
        .then(() => { clearTimeout(timer); tLoading = false; tSetBusyUi(); tBuildFilters(); if (tOpened) tNext(); });
    }

    // ---------- Запуск ----------
    fillSvg("logo", "wN"); fillSvg("logo-m", "wN");
    // Слон на фоне: тот же силуэт, но с мягким песочным градиентом вместо чёрного контура
    $("deco").innerHTML =
      '<defs><linearGradient id="gBishop" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#ead9b0"/><stop offset=".55" stop-color="#b99f6d"/><stop offset="1" stop-color="#6b5736"/>' +
      '</linearGradient></defs>' +
      '<g fill="url(#gBishop)">' + ART.B.body + '</g>' +
      '<g fill="none" stroke="#3a2d1a" stroke-opacity=".55" stroke-width="1" stroke-linecap="round">' + ART.B.detail + '</g>';
    $("btn-next").onclick = nextMove;
    $("btn-back").onclick = prevMove;
    $("btn-reset").onclick = resetBoard;
    document.addEventListener("keydown", e => {
      if (e.target && /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;   // стрелки в списках не листают ходы
      if (e.key === "ArrowRight") nextMove(); else if (e.key === "ArrowLeft") prevMove();
    });
    $("btn-train").onclick = () => { if (TR.on) { stopTraining(); step = 0; render(); } else startTraining(); };
    $("board").addEventListener("click", e => { if (!TR.on) return; const q = e.target.closest(".sq"); if (q) trClick(+q.dataset.i); });
    buildCatTabs(); buildSideTabs(); selectLesson(0); tInit(); probeLichess();

    // ============================================================
    // МОСТ К АНАЛИЗАТОРУ Stockfish (window.__chessBridge)
    // Даёт engine-manager.js доступ к внутренним функциям доски
    // ============================================================
    function stateToFen(st) {
      let fen = '';
      for (let r = 7; r >= 0; r--) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = st.b[r * 8 + f];
          if (!p) { empty++; continue; }
          if (empty > 0) { fen += empty; empty = 0; }
          fen += p[0] === 'w' ? p[1] : p[1].toLowerCase();
        }
        if (empty > 0) fen += empty;
        if (r > 0) fen += '/';
      }
      fen += ' ' + st.turn;
      let cs = '';
      if (st.castle.wK) cs += 'K';
      if (st.castle.wQ) cs += 'Q';
      if (st.castle.bK) cs += 'k';
      if (st.castle.bQ) cs += 'q';
      fen += ' ' + (cs || '-');
      fen += ' ' + (st.ep >= 0 ? FILES[st.ep % 8] + (Math.floor(st.ep / 8) + 1) : '-');
      fen += ' 0 1';
      return fen;
    }
    function fenForCurrentLesson() {
      const st = TR.on ? states[TR.i] : states[step];
      return stateToFen(st);
    }

    window.__chessBridge = {
      sqIdx: sqIdx,
      parseFEN: parseFEN,
      applyMove: applyMove,
      legalMoves: legalMoves,
      tSan: tSan,
      tUci: tUci,
      inCheck: inCheck,
      isAttacked: isAttacked,
      startState: startState,
      stateToFen: stateToFen,
      FILES: FILES
    };

    // ============================================================
    // АНАЛИЗАТОР — подписка на StockfishAnalyzer (пишет в секцию #analyzer)
    // ============================================================
    var anVars = { 1: null, 2: null };
    var anCurrentFen = null;
    var anArrowEls = [];

    function anScoreUci(data) {
      var sign = data.fen && data.fen.split(' ')[1] === 'b' ? -1 : 1;   // Stockfish считает за того, чей ход
      if (data.scoreMate !== null) {
        var m = data.scoreMate * sign;
        return (m > 0 ? '+' : '−') + '#' + Math.abs(m);
      }
      if (data.scoreCp !== null) {
        var v = data.scoreCp * sign;
        return (v >= 0 ? '+' : '−') + (Math.abs(v) / 100).toFixed(1);
      }
      return '';
    }

    function anStartAnalysis(fen) {
      anCurrentFen = fen;
      anVars = { 1: null, 2: null };
      anClearArrows();
      var st = parseFEN(fen);
      if (!legalMoves(st).length) {          // партия окончена — считать нечего
        if (window.StockfishAnalyzer) window.StockfishAnalyzer.stop();
        $('an-eval').textContent = inCheck(st) ? 'Мат' : 'Пат';
        $('an-eval').className = 'analyzer-eval';
        $('an-status').textContent = 'Партия окончена';
        $('an-status').className = 'analyzer-status';
        return;
      }
      if (window.StockfishAnalyzer) {
        window.StockfishAnalyzer.setPosition(fen);
        window.StockfishAnalyzer.start();
      }
    }

    function anRedrawArrows() {
      var arrows = [];
      [1, 2].forEach(function(vNum) {
        var vd = anVars[vNum];
        if (!vd || !vd.pv || vd.pv.length < 1) return;
        var s0 = window.__chessBridge.parseFEN(vd.fen || '');
        if (!s0) return;
        var m0 = window.__chessBridge.legalMoves(s0).find(function(x) {
          return x.from === window.__chessBridge.sqIdx(vd.pv[0].slice(0, 2)) &&
                 x.to === window.__chessBridge.sqIdx(vd.pv[0].slice(2, 4));
        });
        if (!m0) return;
        arrows.push({
          from: window.__chessBridge.sqIdx(vd.pv[0].slice(0, 2)),
          to: window.__chessBridge.sqIdx(vd.pv[0].slice(2, 4)),
          color: vNum === 1 ? 'green' : 'blue',
          score: anScoreUci(vd)
        });
      });
      anDrawArrows(arrows);
    }

    if (window.StockfishAnalyzer) {
      window.StockfishAnalyzer.onUpdate(function(data) {
        if (data.type === 'info') {
          anVars[data.multipv || 1] = data;
          anRenderVars(data);
        } else if (data.type === 'bestmove') {
          var statusEl = $('an-status');
          if (statusEl) { statusEl.textContent = 'Готово'; statusEl.className = 'analyzer-status'; }
        } else if (data.type === 'stopped') {
          var statusEl = $('an-status');
          if (statusEl) { statusEl.textContent = 'Остановлен'; statusEl.className = 'analyzer-status'; }
        }
      });
    }

    // ============================================================
    // АНАЛИЗАТОР — отрисовка вариантов и стрелок
    // ============================================================
    function anRenderVars(data) {
      anVars[data.multipv || 1] = data;
      if (data.fen !== anCurrentFen) return;  // только данные текущей позиции
      if (!window.__chessBridge) return;

      var el = $('an-eval');
      var statusEl = $('an-status');
      if (!el) return;

      var v1 = anVars[1];
      var v2 = anVars[2];
      var cur = v1 || v2;
      if (!cur) return;

      var txt = anScoreUci(cur) || '0.0';
      var cls = txt.charAt(0) === '+' ? 'plus' : 'minus';
      el.textContent = txt;
      el.className = 'analyzer-eval ' + cls;

      if (statusEl) {
        statusEl.textContent = 'Вычисляется… (глубина ' + cur.depth + ')';
        statusEl.className = 'analyzer-status running';
      }

      anRedrawArrows();
    }

    // ============================================================
    // АНАЛИЗАТОР — состояние и доска
    // ============================================================
    var AN = {
      step: 0,
      states: [startState()],
      flip: false,
      sel: -1,
      lastFrom: -1,
      lastTo: -1,
      history: []
    };

    function anDrawBoard() {
      var st = AN.states[AN.step];
      var box = $('analyzer-board');
      if (!box) return;
      var flip = AN.flip;
      var chk = inCheck(st) ? kingSq(st.b, st.turn) : -1;
      var legal = AN.sel >= 0 ? legalMoves(st).filter(function(m) { return m.from === AN.sel; }) : [];
      var tgt = {}; legal.forEach(function(m) { tgt[m.to] = 1; });

      var html = '';
      for (var row = 0; row < 8; row++) {
        for (var col = 0; col < 8; col++) {
          var r = flip ? row : 7 - row;
          var f = flip ? 7 - col : col;
          var idx = r * 8 + f;
          var cls = 'sq ' + ((r + f) % 2 === 0 ? 'dark' : 'light');

          if (st.last && (idx === st.last.from || idx === st.last.to)) cls += ' hl';
          if (st.last && idx === st.last.to) cls += ' moved';
          if (idx === chk) cls += ' chk';
          if (idx === AN.sel) cls += ' sel';
          if (tgt[idx]) cls += ' tgt' + (st.b[idx] ? ' cap' : '');
          if (idx === AN.lastFrom) cls += ' best-from';
          if (idx === AN.lastTo) cls += ' best-to';

          html += '<div class="' + cls + '" data-i="' + idx + '">' +
            (st.b[idx] ? pieceHTML(st.b[idx]) : '') +
            (row === 7 ? '<span class="coord f">' + FILES[f] + '</span>' : '') +
            (col === 7 ? '<span class="coord r">' + (r + 1) + '</span>' : '') +
            '</div>';
        }
      }
      box.innerHTML = html;

      box.querySelectorAll('.sq').forEach(function(cell) {
        cell.addEventListener('click', function() {
          var idx = parseInt(this.getAttribute('data-i'), 10);
          anClick(idx);
        });
      });

      var fenEl = $('an-fen');
      if (fenEl) fenEl.value = window.__chessBridge.stateToFen(st);
    }

    function anClick(idx) {
      var st = AN.states[AN.step];
      if (AN.sel >= 0) {
        var m = legalMoves(st).find(function(x) { return x.from === AN.sel && x.to === idx; });
        if (m) { anMakeMove(m); return; }
      }
      var p = st.b[idx];
      AN.sel = p && p[0] === st.turn ? idx : -1;
      anDrawBoard();
    }

    function anMakeMove(m) {
      var st = AN.states[AN.step];
      var san = window.__chessBridge.tSan(st, m);
      var ns = applyMove(st, m);
      AN.states = AN.states.slice(0, AN.step + 1);
      AN.states.push(ns);
      AN.step++;
      AN.sel = -1;
      AN.lastFrom = m.from;
      AN.lastTo = m.to;
      AN.history.length = AN.step - 1;
      AN.history.push({ san: san, from: m.from, to: m.to });
      anDrawBoard();
      anRenderHistory();
      playMove();

      var fen = window.__chessBridge.stateToFen(ns);
      anStartAnalysis(fen);
    }

    function anBack() {
      if (AN.step > 0) {
        AN.step--;
        AN.sel = -1;
        AN.lastFrom = -1; AN.lastTo = -1;
        anDrawBoard();
        anRenderHistory();
        var fen = window.__chessBridge.stateToFen(AN.states[AN.step]);
        anStartAnalysis(fen);
      }
    }

    function anForward() {
      if (AN.step < AN.states.length - 1) {
        AN.step++;
        AN.sel = -1;
        anDrawBoard();
        anRenderHistory();
        var fen = window.__chessBridge.stateToFen(AN.states[AN.step]);
        anStartAnalysis(fen);
      }
    }

    function anFlip() {
      AN.flip = !AN.flip;
      anDrawBoard();
      anClearArrows();
      anRedrawArrows();
    }

    function anReset() {
      AN.states = [startState()];
      AN.step = 0;
      AN.sel = -1;
      AN.lastFrom = -1; AN.lastTo = -1;
      AN.flip = false;
      AN.history = [];
      anDrawBoard();
      anRenderHistory();
      anClearArrows();
      var fenEl = $('an-fen');
      if (fenEl) fenEl.value = window.__chessBridge.stateToFen(startState());
      anStartAnalysis(window.__chessBridge.stateToFen(startState()));
    }

    function anSetFenFromInput() {
      var fenEl = $('an-fen');
      if (!fenEl) return;
      try {
        var st = parseFEN(fenEl.value);
        AN.states = [st];
        AN.step = 0;
        AN.sel = -1;
        AN.lastFrom = -1; AN.lastTo = -1;
        AN.flip = false;
        AN.history = [];
        anDrawBoard();
        anRenderHistory();
        anClearArrows();
        anStartAnalysis(fenEl.value);
      } catch (e) {}
    }

    function anClearArrows() {
      var svg = $('an-arrows');
      if (svg) svg.innerHTML = '';
      anArrowEls = [];
    }

    function anDrawArrows(arrows) {
      var svg = $('an-arrows');
      if (!svg) return;

      var box = $('analyzer-board');
      if (!box) return;

      var flip = AN.flip;
      var sqSize = 50;                      // координаты внутри SVG: доска 400×400
      svg.setAttribute('viewBox', '0 0 400 400');

      function sqCenter(idx) {
        var r = Math.floor(idx / 8);
        var f = idx % 8;
        // на экране сверху 8-я горизонталь, а на повёрнутой доске — 1-я
        if (flip) f = 7 - f; else r = 7 - r;
        return { x: (f + 0.5) * sqSize, y: (r + 0.5) * sqSize };
      }

      var svgNS = 'http://www.w3.org/2000/svg';

      while (anArrowEls.length > arrows.length) {
        var old = anArrowEls.pop();
        [old.line, old.poly, old.bg, old.txt].forEach(function(e) {
          if (e && e.parentNode === svg) svg.removeChild(e);
        });
      }

      arrows.forEach(function(a, i) {
        var e = anArrowEls[i];
        if (!e) {
          e = {};
          e.line = document.createElementNS(svgNS, 'line');
          e.poly = document.createElementNS(svgNS, 'polygon');
          e.bg = document.createElementNS(svgNS, 'rect');
          e.txt = document.createElementNS(svgNS, 'text');
          e.bg.setAttribute('class', 'arrow-badge-bg');
          e.txt.setAttribute('class', 'arrow-badge');
          e.txt.setAttribute('dominant-baseline', 'middle');
          svg.appendChild(e.line);
          svg.appendChild(e.poly);
          svg.appendChild(e.bg);
          svg.appendChild(e.txt);
          anArrowEls[i] = e;
        }

        var c1 = sqCenter(a.from);
        var c2 = sqCenter(a.to);
        e.line.setAttribute('x1', c1.x);
        e.line.setAttribute('y1', c1.y);
        e.line.setAttribute('x2', c2.x);
        e.line.setAttribute('y2', c2.y);
        e.line.setAttribute('class', 'arrow-line ' + a.color);

        var dx = c2.x - c1.x;
        var dy = c2.y - c1.y;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len < 1) {
          e.line.style.display = 'none';
          e.poly.style.display = 'none';
          e.bg.style.display = 'none';
          e.txt.style.display = 'none';
          return;
        }
        e.line.style.display = '';
        e.poly.style.display = '';
        var ux = dx / len;
        var uy = dy / len;
        var perpX = -uy;
        var perpY = ux;
        var headLen = 14;
        var headW = 8;
        var p1x = c2.x - ux * headLen;
        var p1y = c2.y - uy * headLen;
        var p2x = p1x + perpX * headW;
        var p2y = p1y + perpY * headW;
        var p3x = p1x - perpX * headW;
        var p3y = p1y - perpY * headW;
        e.poly.setAttribute('points', c2.x + ',' + c2.y + ' ' + p2x + ',' + p2y + ' ' + p3x + ',' + p3y);
        e.poly.setAttribute('class', 'arrow-line ' + a.color);

        if (a.score) {
          e.txt.textContent = a.score;
          e.txt.setAttribute('x', (c1.x + c2.x) / 2);
          e.txt.setAttribute('y', (c1.y + c2.y) / 2);
          var bb = e.txt.getBBox();
          e.bg.setAttribute('x', bb.x - 5);
          e.bg.setAttribute('y', bb.y - 2);
          e.bg.setAttribute('width', bb.width + 10);
          e.bg.setAttribute('height', bb.height + 4);
          e.bg.setAttribute('fill', '#ffffff');
          e.bg.setAttribute('opacity', '0.9');
          e.bg.style.display = '';
          e.txt.style.display = '';
        } else {
          e.bg.style.display = 'none';
          e.txt.style.display = 'none';
        }
      });
    }

    function anRenderHistory() {
      var box = $('an-hist-list');
      if (!box) return;
      var html = '';
      var activeIdx = AN.step - 1;
      for (var i = 0; i < AN.history.length; i++) {
        var entry = AN.history[i];
        if (i % 2 === 0) html += '<div class="an-hist-pair"><span class="an-hist-num">' + (Math.floor(i / 2) + 1) + '.</span>';
        var active = (i === activeIdx) ? ' active' : '';
        html += '<span class="an-hist-move' + active + '" data-target="' + (i + 1) + '">' + entry.san + '</span>';
        if (i % 2 === 1 || i === AN.history.length - 1) html += '</div>';
      }
      if (!html) html = '<span style="color:var(--muted); font-size:0.9rem">Ходов пока нет</span>';
      box.innerHTML = html;
      box.querySelectorAll('.an-hist-move').forEach(function(el) {
        el.onclick = function() { anJumpTo(+el.getAttribute('data-target')); };
      });
    }

    function anJumpTo(target) {
      if (target < 1 || target >= AN.states.length || target === AN.step) return;
      AN.step = target;
      AN.sel = -1;
      AN.lastFrom = -1; AN.lastTo = -1;
      anDrawBoard();
      anRenderHistory();
      var fen = window.__chessBridge.stateToFen(AN.states[target]);
      anStartAnalysis(fen);
    }

    // Кнопки управления анализатором
    function anInitButtons() {
      var btnBack = $('an-btn-back');
      var btnFwd = $('an-btn-fwd');
      var btnFlip = $('an-btn-flip');
      var btnReset = $('an-btn-reset');
      var btnCopy = $('an-fen-copy');

      if (btnBack) btnBack.onclick = anBack;
      if (btnFwd) btnFwd.onclick = anForward;
      if (btnFlip) btnFlip.onclick = anFlip;
      if (btnReset) btnReset.onclick = anReset;
      if (btnCopy) btnCopy.onclick = function() {
        var fenEl = $('an-fen');
        if (!fenEl) return;
        fenEl.select();
        try { document.execCommand('copy'); } catch (e) {}
        var old = btnCopy.textContent;
        btnCopy.textContent = 'Скопировано!';
        setTimeout(function() { btnCopy.textContent = old; }, 1200);
      };
    }

    // Инициализация анализатора
    function anInit() {
      anDrawBoard();
      anInitButtons();

      var fenEl = $('an-fen');
      if (fenEl) {
        fenEl.onclick = function() { this.select(); };
      }
    }

    anInit();
    initSections();
  /*UI-END*/
