/* Shared shell for the games inside Zaman Quiz Games: back-to-home confirmation + the ONE service worker (../sw.js). */
(function () {
  var bar = document.getElementById('hubBar');
  if (bar) bar.addEventListener('click', function (e) {
    var g = document.getElementById('game'), result = document.getElementById('result');
    var playing = g && !g.hidden && !(result && !result.hidden);
    if (playing && !confirm('ഗെയിം വിട്ട് ഹോമിലേക്ക് പോകണോ? നിങ്ങളുടെ റൂമിലേക്ക് പിന്നീട് തിരികെ വരാം.')) e.preventDefault();
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js').catch(function () {}); });
})();
