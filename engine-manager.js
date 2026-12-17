/* ============================================================
   ENGINE MANAGER — бесплатный анализатор на базе Stockfish 19 Lite
   Публичный интерфейс: window.StockfishAnalyzer
   Методы: start(), stop(), setPosition(fen), onUpdate(cb)
   ============================================================ */
window.StockfishAnalyzer = (function() {
  'use strict';

  var worker = null;
  var isRunning = false;
  var currentFen = null;    // позиция, которую нужно анализировать
  var searchFen = null;     // позиция, которую движок считает прямо сейчас
  var searching = false;    // ждём bestmove от текущего расчёта
  var restart = false;      // позиция сменилась: после bestmove начать заново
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

  function go() {
    searchFen = currentFen;
    searching = true;
    restart = false;
    worker.postMessage('position fen ' + searchFen);
    worker.postMessage('go depth ' + depth);
  }

  // Прервать старый расчёт; новый начнётся, когда движок ответит bestmove
  function interrupt() {
    if (!searching || restart) return;
    restart = true;
    worker.postMessage('stop');
  }

  function onInfo(msg) {
    if (restart || !isRunning) return;   // запоздавшие строки от прошлой позиции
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
      scoreCp: scoreCp, scoreMate: scoreMate, pv: pv, fen: searchFen
    });
  }

  function onBestmove(msg) {
    var uci = msg.split(/\s+/)[1];
    searching = false;
    if (restart) { if (isRunning) go(); return; }
    if (!isRunning) return;
    isRunning = false;
    notify({ type: 'bestmove', uci: uci, fen: searchFen });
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
      if (!worker || !currentFen) return;
      isRunning = true;
      if (!searching) go();
    },
    stop: function() {
      isRunning = false;
      restart = false;
      if (searching && worker) worker.postMessage('stop');
      notify({ type: 'stopped' });
    },
    setPosition: function(fen) {
      currentFen = fen;
      interrupt();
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

})();

window.StockfishAnalyzer.init();