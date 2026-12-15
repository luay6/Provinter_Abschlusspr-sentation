/* Videos auf Folien ([data-folienvideo]): Sie spielen nur, solange ihre Folie sichtbar ist.
   - Dankfolie: Provinter läuft als Schleife in einem schwebenden, gekippten Fenster (.monitor).
   - Folie „Suchen statt Bearbeiten“: der echte PVS-Vergüten-Client, die Fehlerliste läuft ohne Ende.
   Standbild und reduzierte Bewegung: ruhiges Einzelbild an der Stelle data-standbild (Sekunden). */
(function () {
	'use strict';

	const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
	const standbild = new URLSearchParams(location.search).has('standbild');

	const videos = Array.from(document.querySelectorAll('video[data-folienvideo]')).map((video) => ({
		video,
		folie: video.closest('.folie'),
		zeit: Number(video.dataset.standbild) || 0
	}));
	if (!videos.length) return;

	function einzelbild(v) {
		v.video.pause();
		const setzen = () => { v.video.currentTime = v.zeit; };
		if (v.video.readyState >= 1) setzen(); else v.video.addEventListener('loadedmetadata', setzen, { once: true });
	}

	// [data-gleichlauf]: zweite Ansicht desselben Videos (Lupe); sie läuft im Takt des ersten Videos ihrer Folie.
	videos.forEach((v) => {
		if (!('gleichlauf' in v.video.dataset)) return;
		const haupt = videos.find((w) => w.folie === v.folie && w !== v && !('gleichlauf' in w.video.dataset));
		if (!haupt) return;
		const angleichen = () => { if (Math.abs(v.video.currentTime - haupt.video.currentTime) > .05) v.video.currentTime = haupt.video.currentTime; };
		v.video.addEventListener('playing', angleichen);
		haupt.video.addEventListener('seeked', angleichen);
		haupt.video.addEventListener('playing', angleichen);
	});

	let aktuelleFolie = null;
	function abspielen() {
		videos.forEach((v) => {
			if (v.folie !== aktuelleFolie || document.hidden) { v.video.pause(); return; }
			if (standbild || ruhig.matches) einzelbild(v);
			else v.video.play().catch(() => {});
		});
	}
	document.addEventListener('folie:wechsel', (e) => { aktuelleFolie = e.detail.folie; abspielen(); });
	document.addEventListener('visibilitychange', abspielen);
})();
