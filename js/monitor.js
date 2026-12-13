/* Dankfolie: Provinter läuft als Videoschleife in einem schwebenden, perspektivisch gekippten Fenster
   (Darstellung in CSS, .monitor). Das Video spielt nur, solange die Dankfolie sichtbar ist.
   Standbild und reduzierte Bewegung: ruhiges Einzelbild aus der Mitte der Tour. */
(function () {
	'use strict';

	const folie = document.querySelector('.folie--schluss');
	const video = folie && folie.querySelector('.monitor-video');
	if (!video) return;

	const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
	const standbild = new URLSearchParams(location.search).has('standbild');
	const STANDBILD_ZEIT = 27; // Lotse und KI-Frage im Bild

	function einzelbild() {
		video.pause();
		const setzen = () => { video.currentTime = STANDBILD_ZEIT; };
		if (video.readyState >= 1) setzen(); else video.addEventListener('loadedmetadata', setzen, { once: true });
	}

	let aktiv = false;
	document.addEventListener('folie:wechsel', (e) => {
		aktiv = e.detail.folie === folie;
		if (!aktiv) { video.pause(); return; }
		if (standbild || ruhig.matches) einzelbild();
		else video.play().catch(() => {});
	});
	document.addEventListener('visibilitychange', () => {
		if (document.hidden) video.pause();
		else if (aktiv && !standbild && !ruhig.matches) video.play().catch(() => {});
	});
})();
