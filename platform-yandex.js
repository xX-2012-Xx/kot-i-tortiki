/* Интеграция SDK Яндекс Игр.
 * Подключается только в сборке для Яндекс Игр (platform= yandex) после game.js.
 * В обычной сборке (GitHub Pages / itch.io) файл не используется, а хуки
 * window.__ccGameplay в game.js просто не вызываются (undefined).
 *
 * Что делает:
 *  - инициализирует YaGames (скрипт /sdk.js подключён в <head> сборки);
 *  - вызывает LoadingAPI.ready(), когда меню уже отрисовано и доступно;
 *  - размечает геймплей через GameplayAPI.start()/stop() по хукам игры;
 *  - ставит игру на паузу и глушит звук по событию game_api_pause;
 *  - глушит звук при потере фокуса окна (требование 1.3 Яндекс Игр).
 */
(function () {
  'use strict';

  var sdk = null;
  var gameplayStarted = false;
  var pausedBySdk = false;

  function gameplayStart() {
    if (!sdk || gameplayStarted) return;
    gameplayStarted = true;
    try {
      if (sdk.features && sdk.features.GameplayAPI) sdk.features.GameplayAPI.start();
    } catch (e) { /* ignore */ }
  }

  function gameplayStop() {
    if (!sdk || !gameplayStarted) return;
    gameplayStarted = false;
    try {
      if (sdk.features && sdk.features.GameplayAPI) sdk.features.GameplayAPI.stop();
    } catch (e) { /* ignore */ }
  }

  function suspendAudio(suspend) {
    try {
      if (typeof actx === 'undefined' || !actx) return;
      if (suspend) {
        if (actx.state === 'running') actx.suspend();
      } else if (actx.state === 'suspended' && profile.sound) {
        actx.resume();
      }
    } catch (e) { /* ignore */ }
  }

  // Хуки для game.js: вызываются при смене состояния игры.
  window.__ccGameplay = { start: gameplayStart, stop: gameplayStop };

  function init() {
    if (typeof window.YaGames === 'undefined' || typeof window.YaGames.init !== 'function') return;
    window.YaGames.init().then(function (ysdk) {
      sdk = ysdk;
      // Игра уже отрисована и ждёт действий игрока (меню/модалка первого запуска).
      try {
        if (sdk.features && sdk.features.LoadingAPI) sdk.features.LoadingAPI.ready();
      } catch (e) { /* ignore */ }
      if (game.state === 'playing') gameplayStart();
      if (typeof sdk.on === 'function') {
        sdk.on('game_api_pause', function () {
          // Платформа сама сообщает о паузе (реклама, сворачивание, другая вкладка):
          // останавливаем геймплей и звук.
          if (game.state === 'playing') {
            pausedBySdk = true;
            pauseGame();
          }
          suspendAudio(true);
        });
        sdk.on('game_api_resume', function () {
          suspendAudio(false);
          // Возобновляем, только если паузу поставили именно по событию SDK.
          if (pausedBySdk) {
            pausedBySdk = false;
            if (game.state === 'paused') resumeGame();
          }
        });
      }
    }).catch(function (err) {
      try { console.error('YaGames.init failed:', err); } catch (e) { /* ignore */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.addEventListener('blur', function () { suspendAudio(true); });
  window.addEventListener('focus', function () { suspendAudio(false); });
})();
