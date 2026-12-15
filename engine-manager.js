/* ============================================================
   ENGINE MANAGER — бесплатный анализатор на базе Stockfish 19 Lite
   Публичный интерфейс: window.StockfishAnalyzer
   Методы: start(), stop(), setPosition(fen), onUpdate(cb)
   ============================================================ */
window.StockfishAnalyzer = (function() {
  'use strict';

  var worker = null;
  var isRunning = false;
  var currentFen = null;
  var listeners = [];
  var depth = 16;
  var multiPV = 2;

  function initWorker() {
    if (typeof Worker === 'undefined') {
      console.warn('Web Worker не поддерживается браузером');
      return;
    }
    if (worker) return;
    worker = new Worker('./engine/stockfish-19-lite-single.js');
    worker.onmessage = onWorkerMessage;
    worker.postMessage('uci');
    worker.postMessage('isready');
    worker.postMessage('setoption name MultiPV value ' + multiPV);
    worker.postMessage('setoption name Threads value 1');
    worker.postMessage('setoption name Hash value 16');
  }

  function onWorkerMessage(e) {
    var msg = e.data;
    if (typeof msg !== 'string') return;
    if (msg === 'readyok') { return; }
    if (msg.indexOf('bestmove') === 0) { onBestmove(msg); return; }
    if (msg.indexOf('info') === 0) { onInfo(msg); return; }
  }

  function onInfo(msg) {
    var parts = msg.split(/\s+/);
    var multipv = 1;
    var depthVal = 0;
    var scoreCp = null;
    var scoreMate = null;
    var pv = [];
    var i;

    for (i = 0; i < parts.length; i++) {
      if (parts[i] === 'multipv') { multipv = +parts[++i] || 1; }
      else if (parts[i] === 'depth') { depthVal = +parts[++i] || 0; }
      else if (parts[i] === 'score') {
        var type = parts[++i];
        if (type === 'cp') scoreCp = +parts[++i];
        else if (type === 'mate') scoreMate = +parts[++i];
      }
      else if (parts[i] === 'pv') {
        i++;
        while (i < parts.length &&
               parts[i] !== 'depth' && parts[i] !== 'seldepth' &&
               parts[i] !== 'score' && parts[i] !== 'time' &&
               parts[i] !== 'nodes' && parts[i] !== 'nps' &&
               parts[i] !== 'hash' && parts[i] !== 'tbhits' &&
               parts[i] !== 'multipv' && parts[i] !== 'currmove' &&
               parts[i] !== 'refutation') {
          pv.push(parts[i]);
          i++;
        }
        i--;
      }
    }
    if (pv.length === 0 && scoreCp === null && scoreMate === null) return;
    notify({
      type: 'info', multipv: multipv, depth: depthVal,
      scoreCp: scoreCp, scoreMate: scoreMate, pv: pv, fen: currentFen
    });
  }

  function onBestmove(msg) {
    var parts = msg.split(/\s+/);
    var uci = parts[1];
    isRunning = false;
    var san = uciToSan(currentFen, uci);
    var from = -1, to = -1;
    if (uci && uci.length >= 4) {
      from = sqIdxFromUci(uci.slice(0, 2));
      to = sqIdxFromUci(uci.slice(2, 4));
    }
    notify({ type: 'bestmove', uci: uci, san: san, from: from, to: to, fen: currentFen });
    applyHighlight(from, to);
  }

  function notify(data) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](data); } catch (e) { console.error('Ошибка слушателя анализатора:', e); }
    }
  }

  return {
    init: function() { initWorker(); },
    start: function() {
      initWorker();
      if (!worker || !currentFen || isRunning) return;
      isRunning = true;
      worker.postMessage('stop');
      worker.postMessage('position fen ' + currentFen);
      worker.postMessage('go depth ' + depth);
    },
    stop: function() {
      if (worker) worker.postMessage('stop');
      isRunning = false;
      clearHighlight();
      notify({ type: 'stopped' });
    },
    setPosition: function(fen) {
      currentFen = fen;
      clearHighlight();
      if (isRunning && worker) {
        worker.postMessage('stop');
        worker.postMessage('position fen ' + fen);
        worker.postMessage('go depth ' + depth);
      }
    },
    onUpdate: function(cb) {
      listeners.push(cb);
      return function unsubscribe() {
        listeners = listeners.filter(function(l) { return l !== cb; });
      };
    },
    setDepth: function(d) { depth = d; },
    setMultiPV: function(n) {
      multiPV = n;
      if (worker) worker.postMessage('setoption name MultiPV value ' + n);
    },
    isRunning: function() { return isRunning; }
  };

  function sqIdxFromUci(sq) {
    return (sq.charCodeAt(1) - 49) * 8 + (sq.charCodeAt(0) - 97);
  }

  function uciToSan(fen, uci) {
    if (!uci) return '—';
    var bridge = window.__chessBridge;
    if (!bridge) return uci;
    try {
      var st = bridge.parseFEN(fen);
      var from = sqIdxFromUci(uci.slice(0, 2));
      var to = sqIdxFromUci(uci.slice(2, 4));
      var promo = uci.length > 4 ? uci[4].toUpperCase() : '';
      var move = bridge.legalMoves(st).find(function(m) {
        if (m.from !== from || m.to !== to) return false;
        if (m.promo && promo) return m.promoTo === promo;
        if (m.promo && !promo) return false;
        return true;
      });
      if (!move) return uci;
      if (move.promo && promo) move.promoTo = promo;
      return bridge.tSan(st, move);
    } catch (e) { return uci; }
  }

  function applyHighlight(from, to) {
    clearHighlight();
    if (from < 0 || to < 0) return;
    ['board', 'tboard'].forEach(function(id) {
      var box = document.getElementById(id);
      if (!box) return;
      var fromEl = box.querySelector('.sq[data-i="' + from + '"]');
      var toEl = box.querySelector('.sq[data-i="' + to + '"]');
      if (fromEl) fromEl.classList.add('best-from');
      if (toEl) toEl.classList.add('best-to');
    });
  }

  function clearHighlight() {
    ['board', 'tboard'].forEach(function(id) {
      var box = document.getElementById(id);
      if (!box) return;
      box.querySelectorAll('.sq.best-from, .sq.best-to').forEach(function(el) {
        el.classList.remove('best-from', 'best-to');
      });
    });
  }
})();

window.StockfishAnalyzer.init();