/* Erzeugt die wiederholten Bildteile der Folien, damit index.html lesbar bleibt:
   - [data-alt-liste]    Zeilen der alten PVS-Fehlerliste (Nachbau, Beispieldaten)
   - [data-alt-fenster]  die Fenster des alten Clients (GV und VS, Vorgänge, Einzelprodukte, Vermittler, Übersteuerung)
   - [data-pakete]       250 Zeilen, die sich zu 54 Verträgen (KV | LV | UV) und zu sechs Meldungen bündeln
   - [data-fliessen]     Text, dessen Wörter bei jedem Aufbauschritt weich an ihren neuen Platz gleiten
   - [data-clips]        acht kurze Schleifen für „Wir haben noch mehr“ (Nachbauten aus der App)
   Alle Daten sind erfunden. Läuft vor deck.js. */
(function () {
	'use strict';

	function zufall(saat) { const x = Math.sin(saat * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }
	function element(tag, klasse, text) {
		const el = document.createElement(tag);
		if (klasse) el.className = klasse;
		if (text !== undefined) el.textContent = text;
		return el;
	}
	function vsNummer(saat) {
		return '09' + String(50100 + Math.floor(zufall(saat) * 899)).padStart(5, '0') + '/' + (1 + Math.floor(zufall(saat + 3) * 3));
	}

	/* ---- Alte Fehlerliste ---- */

	const MELDUNGEN = [
		['F', 'PBD fehlt im Geschäftsvorfall'],
		['H', 'Kondition zu Vermittler fehlt'],
		['F', 'Teilungssatz ungültig'],
		['F', 'Einzelprodukt ohne Tarif'],
		['H', 'Vorgangsart nicht zulässig'],
		['F', 'Abrechnungs-BD fehlt'],
		['H', 'Übersteuerung ohne Bewertung'],
		['F', 'Vermittlerrolle unbekannt']
	];
	const SPARTEN = ['KV', 'KV', 'LV', 'KV', 'UV', 'SV', 'LV'];
	const VERTRAG = '0950131/1';
	const MARKIERT = [2, 8, 15, 21, 28];

	document.querySelectorAll('[data-alt-liste]').forEach((rumpf) => {
		const anzahl = Number(rumpf.dataset.altListe) || 34;
		for (let i = 0; i < anzahl; i++) {
			const markiert = MARKIERT.includes(i);
			const m = markiert ? MELDUNGEN[MARKIERT.indexOf(i) % MELDUNGEN.length] : MELDUNGEN[Math.floor(zufall(i + 7) * MELDUNGEN.length)];
			const tag = String(1 + Math.floor(zufall(i + 11) * 28)).padStart(2, '0');
			const zeile = element('tr', markiert ? 'markiert' : '');
			zeile.style.setProperty('--i', i);
			[markiert ? 'KV' : SPARTEN[Math.floor(zufall(i + 5) * SPARTEN.length)], markiert ? VERTRAG : vsNummer(i), m[0], m[1], tag + '.10.2026']
				.forEach((wert) => zeile.appendChild(element('td', '', wert)));
			rumpf.appendChild(zeile);
		}
	});

	/* ---- Fenster des alten Clients ---- */

	const FENSTER = {
		gv: {
			titel: 'Geschäftsvorfall und Versicherungsschein (GV-Daten / VS-Daten)',
			felder: [['Rückbezug zu GV', '0'], ['Geschäftsvorfall', 'manuelle Korrektur unter Berichtigung'], ['Status', 'Folgeverarbeitung nach Status Fehler'],
				['IBD', '0'], ['PBD', '0'], ['Antragsdatum', ''], ['Policierungs-Dat.', ''], ['KOV / Aktion', ''], ['Mehrfachvertragsnummer', '0']]
		},
		vorgaenge: {
			titel: 'Geschäftsvorfall / Vorgänge',
			felder: [['Laufende Nummer', '0'], ['Vorgangsart', ''], ['Stornogrund', '']],
			anzahl: 'Vorgänge: Anzahl 0', spalten: ['LfdNr.', 'Vorgangsart', 'Stornogrund'],
			aktionen: ['Neu', 'Bearbeiten', 'Übernehmen', 'Verwerfen', 'Löschen']
		},
		einzelprodukte: {
			titel: 'Geschäftsvorfall / Einzelprodukte',
			felder: [['Einzelprodukt', ''], ['Tarifname', ''], ['Zahldauer', '0'], ['Alter VP', '0'], ['Laufzeit', '0'], ['Sollbeitrag', '0,00'], ['Inkassobeitrag', '0,00']],
			anzahl: 'Einzelprodukte: Anzahl 0', spalten: ['Einzelprodukt', 'EP-Nr.', 'Wirksamkeit-Datum', 'Jahresbeitrag', 'Laufzeit']
		},
		vermittler: {
			titel: 'Geschäftsvorfall / Vermittler',
			felder: [['Vermittlernummer', ''], ['Rolle', ''], ['Teilungssatz (in %)', ''], ['Abrechnungs-BD', '']],
			anzahl: 'Vermittler: Anzahl 0', spalten: ['Externe Nr./Unterstellter', 'Rolle', 'Teilungssatz (%)', 'Abrechnungs-BD']
		},
		uebersteuerung: {
			titel: 'Geschäftsvorfall / Übersteuerungen',
			felder: [['Übersteuerungsart', ''], ['Vermittler', ''], ['Anspruchsart', ''], ['Bewertungsart', ''], ['Konditionssatz', '']],
			anzahl: 'Übersteuerungen: Anzahl 0', spalten: ['Übersteuerungsart', 'Vermittler', 'Einzelprodukt', 'Bewertungsart', 'Anspruch']
		}
	};

	document.querySelectorAll('[data-alt-fenster]').forEach((stapel) => {
		stapel.dataset.altFenster.split(',').forEach((name, n) => {
			const f = FENSTER[name.trim()];
			const fenster = element('div', 'alt-fenster alt-fenster--' + name.trim());
			fenster.style.setProperty('--n', n);
			fenster.appendChild(element('div', 'alt-titel', f.titel));
			fenster.appendChild(element('div', 'alt-band'));
			const felder = element('div', 'alt-felder');
			f.felder.forEach(([beschriftung, wert]) => {
				felder.appendChild(element('span', 'alt-beschriftung', beschriftung));
				felder.appendChild(element('span', 'alt-wert' + (wert.length > 6 ? ' alt-wert--lang' : ''), wert));
			});
			fenster.appendChild(felder);
			if (f.spalten) {
				fenster.appendChild(element('div', 'alt-anzahl', f.anzahl));
				const kopf = element('div', 'alt-tabkopf');
				f.spalten.forEach((s) => kopf.appendChild(element('span', '', s)));
				fenster.appendChild(kopf);
				fenster.appendChild(element('div', 'alt-tabrumpf'));
			}
			if (f.aktionen) {
				const leiste = element('div', 'alt-aktionen');
				f.aktionen.forEach((a) => leiste.appendChild(element('span', '', '» ' + a)));
				fenster.appendChild(leiste);
			}
			stapel.appendChild(fenster);
		});
	});

	/* ---- Unzählige Zeilen werden 54 Verträge (KV | LV | UV) und sechs Meldungen ---- */

	document.querySelectorAll('[data-pakete]').forEach((feld) => {
		const ZEILEN = 250;
		const SPALTEN = 3;
		const SPALTE_B = 128;      // Breite eines Pakets
		const RASTER_X = 138;
		const RASTER_Y = 46;
		const KOPF = 62;           // Platz für die Überschrift der Sparte
		// Jede Sparte füllt volle Reihen: zusammen ergeben die Pakete zwei gleich hohe Blöcke.
		const SPARTEN_LAGE = [
			{ kurz: 'KV', lang: 'Krankenversicherung', anzahl: 30, x: 0, y: 0 },
			{ kurz: 'LV', lang: 'Lebensversicherung', anzahl: 15, x: 436, y: 0 },
			{ kurz: 'UV', lang: 'Unfallversicherung', anzahl: 9, x: 436, y: 322 }
		];
		const PAKETE = SPARTEN_LAGE.reduce((s, l) => s + l.anzahl, 0);

		// Paketgrößen zwischen 2 und 9, zusammen genau 250.
		const groessen = new Array(PAKETE).fill(Math.floor(ZEILEN / PAKETE));
		for (let k = 0; k < ZEILEN - groessen.length * groessen[0]; k++) groessen[(k * 7) % PAKETE]++;
		for (let i = 0; i < 400; i++) {
			const a = Math.floor(zufall(i * 2 + 1) * PAKETE);
			const b = Math.floor(zufall(i * 2 + 2) * PAKETE);
			if (a !== b && groessen[a] > 2 && groessen[b] < 9) { groessen[a]--; groessen[b]++; }
		}
		// Das erste Paket ist der Beispielvertrag mit seinen fünf Meldungen (wie auf Folie 2); die Summe bleibt 250.
		for (let g = 1; groessen[0] !== 5 && g < PAKETE; g++) {
			while (groessen[0] > 5 && groessen[g] < 9) { groessen[0]--; groessen[g]++; }
			while (groessen[0] < 5 && groessen[g] > 2) { groessen[0]++; groessen[g]--; }
		}
		// Zeilen eines Vertrags liegen verstreut: Plätze mischen.
		const plaetze = Array.from({ length: ZEILEN }, (_, i) => i);
		for (let i = ZEILEN - 1; i > 0; i--) {
			const j = Math.floor(zufall(i + 101) * (i + 1));
			[plaetze[i], plaetze[j]] = [plaetze[j], plaetze[i]];
		}

		// Sechs Meldungen, zusammen 250 Zeilen (Testdaten), absteigend.
		const GRUPPEN = [['Muster A', 78], ['Muster B', 61], ['Muster C', 49], ['Muster D', 32], ['Muster E', 20], ['Muster F', 10]];
		const RASTER_G = 84;

		let zeiger = 0;
		let g = 0;
		SPARTEN_LAGE.forEach((lage) => {
			lage.zeilen = 0;
			for (let platzNr = 0; platzNr < lage.anzahl; platzNr++, g++) {
				const groesse = groessen[g];
				lage.zeilen += groesse;
				const x1 = lage.x + (platzNr % SPALTEN) * RASTER_X;
				const y1 = lage.y + KOPF + Math.floor(platzNr / SPALTEN) * RASTER_Y;
				for (let j = 0; j < groesse; j++) {
					const platz = plaetze[zeiger++];
					const balken = element('i', 'balken');
					balken.style.setProperty('--x0', (platz % 10) * 84 + 'px');
					balken.style.setProperty('--y0', Math.floor(platz / 10) * 22 + 'px');
					balken.style.setProperty('--x1', x1 + SPALTE_B / 2 - 35 + 'px');
					balken.style.setProperty('--y1', y1 + 16 + 'px');
					balken.style.setProperty('--d', (g * 13 + j * 8) + 'ms');
					feld.appendChild(balken);
				}
				const paket = element('span', 'paket paket--' + lage.kurz.toLowerCase());
				paket.style.setProperty('--x1', x1 + 'px');
				paket.style.setProperty('--y1', y1 + 'px');
				paket.style.setProperty('--d', (g * 13 + 520) + 'ms');
				paket.appendChild(element('span', 'paket-vs', g === 0 ? VERTRAG : vsNummer(g + 300)));
				paket.appendChild(element('span', 'paket-zahl', String(groesse)));
				// Schritt 2: Jedes Paket fliegt in die Zeile „seiner“ Meldung und geht dort auf.
				paket.style.setProperty('--x2', 640 + (g % 3) * 20 + 'px');
				paket.style.setProperty('--y2', (g % GRUPPEN.length) * RASTER_G + 12 + 'px');
				paket.style.setProperty('--d2', (g * 9) + 'ms');
				feld.appendChild(paket);
			}
		});

		// Überschriften der Sparten (nur in Schritt 1 sichtbar). Die Zahlen folgen aus den Testdaten.
		SPARTEN_LAGE.forEach((lage, k) => {
			const kopf = element('p', 'sparte');
			kopf.style.setProperty('--x1', lage.x + 'px');
			kopf.style.setProperty('--y1', lage.y + 'px');
			kopf.style.setProperty('--d', 300 + k * 140 + 'ms');
			kopf.appendChild(element('b', '', lage.kurz));
			kopf.appendChild(element('span', '', lage.lang));
			kopf.appendChild(element('em', '', lage.anzahl + ' Verträge · ' + lage.zeilen + ' Zeilen'));
			feld.appendChild(kopf);
		});

		GRUPPEN.forEach(([text, zahl], r) => {
			const gruppe = element('span', r === 0 ? 'gruppe gruppe--erste' : 'gruppe');
			gruppe.style.setProperty('--y2', r * RASTER_G + 'px');
			gruppe.style.setProperty('--w', (zahl / GRUPPEN[0][1] * 100).toFixed(1) + '%');
			gruppe.style.setProperty('--d', (r * 70 + 600) + 'ms');
			gruppe.appendChild(element('span', 'gruppe-text', text));
			gruppe.appendChild(element('span', 'paket-zahl', String(zahl)));
			feld.appendChild(gruppe);
		});
	});

	/* ---- Fließender Text: Wörter gleiten bei jedem Aufbauschritt an ihren neuen Platz ----
	   Schriftgröße und Zeilenumbruch ändern sich sofort; jedes Wort startet an seiner alten Stelle in alter Größe
	   und gleitet von dort ans Ziel. So gibt es keinen Sprung, wenn zwei Zeilen zu einer werden. */

	const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
	document.querySelectorAll('[data-fliessen]').forEach((block) => {
		const woerter = [];
		(function wickeln(knoten) {
			Array.from(knoten.childNodes).forEach((k) => {
				if (k.nodeType === 1) { wickeln(k); return; }
				if (k.nodeType !== 3 || !k.textContent.trim()) return;
				const stueck = document.createDocumentFragment();
				k.textContent.split(/(\s+)/).forEach((teil) => {
					if (!teil) return;
					if (/^\s+$/.test(teil)) { stueck.appendChild(document.createTextNode(teil)); return; }
					const wort = element('span', 'wort', teil);
					woerter.push(wort);
					stueck.appendChild(wort);
				});
				k.replaceWith(stueck);
			});
		})(block);

		const folie = block.closest('.folie');
		let vorher = null;
		let letzterStand = -1;
		// Je Wort: Lage, Höhe, ob sichtbar und in welcher Zeile seines Absatzes es steht.
		const messen = () => {
			const m = woerter.map((w) => {
				const schritt = w.closest('[data-schritt]');
				// Lage relativ zur Überschrift: Ein Absatz im Übergang (transform) wird sonst zum Bezugsrahmen.
				let x = 0, y = 0;
				for (let el = w; el && el !== block; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; }
				return { x, y, h: w.offsetHeight, da: !schritt || schritt.classList.contains('sichtbar'), absatz: w.closest('.zahlen > span') };
			});
			m.forEach((a) => {
				const zeilen = Array.from(new Set(m.filter((b) => b.absatz === a.absatz).map((b) => Math.round(b.y)))).sort((x, y) => x - y);
				a.zeile = zeilen.indexOf(Math.round(a.y));
			});
			return m;
		};

		document.addEventListener('folie:stand', (e) => {
			if (e.detail.folie !== folie) { vorher = null; letzterStand = -1; return; }
			const jetzt = messen();
			const gleiten = vorher && e.detail.stand !== letzterStand && !ruhig.matches && !document.documentElement.classList.contains('standbild');
			if (gleiten) {
				woerter.forEach((w, i) => {
					const a = vorher[i];
					const b = jetzt[i];
					w.getAnimations().forEach((an) => an.cancel());
					if (!a.da || !b.da || !b.h) return;
					const s = a.h / b.h;
					const dx = a.x - b.x;
					const dy = a.y - b.y;
					if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(s - 1) < .01) return;
					const alt = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + s + ')';
					if (a.zeile === b.zeile) {
						// bleibt in seiner Zeile: gleitet und schrumpft an den neuen Platz
						w.animate([{ transform: alt }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.45, 0, .2, 1)' });
					} else {
						// wechselt die Zeile: Auf dem Weg würde es andere Wörter kreuzen. Es blendet am alten Platz aus
						// (schrumpft dabei mit) und am neuen ein.
						const halb = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + (1 + (s - 1) * .5) + ')';
						// Einblenden erst, wenn die Nachbarn fast an ihrem Platz sind.
						w.animate([
							{ transform: alt, opacity: 1, easing: 'ease-in' },
							{ transform: halb, opacity: 0, offset: .3 },
							{ transform: 'translateY(8px)', opacity: 0, offset: .72, easing: 'cubic-bezier(.2, .6, .3, 1)' },
							{ transform: 'none', opacity: 1 }
						], { duration: 1100 });
					}
				});
			}
			vorher = jetzt;
			letzterStand = e.detail.stand;
		});
	});

	/* ---- Wir haben noch mehr: acht Schleifen ---- */

	const leiste = (reiter) => '<div class="ms-leiste"><i class="ms-p"></i>' + (reiter || '') + '</div>';
	const zeilen = (n, breiten) => Array.from({ length: n }, (_, i) => '<i class="ms-z" style="width:' + (breiten[i % breiten.length]) + '%"></i>').join('');
	const zeiger = '<svg class="ms-zeiger" viewBox="0 0 24 24"><use href="#i-zeiger"/></svg>';

	// Dezember 2026 beginnt an einem Dienstag. Markiert: 07.12. bis 18.12. (12 Kalendertage, 10 Werktage Mo–Fr).
	function kalender() {
		let tage = '<i></i>';
		for (let t = 1; t <= 31; t++) {
			const im = t >= 7 && t <= 18;
			tage += '<span class="' + (im ? 'kt-im' : '') + '" style="--i:' + (t - 7) + '">' + t + '</span>';
		}
		return '<div class="kt"><p class="kt-monat">Dezember 2026</p><div class="kt-woche"><b>Mo</b><b>Di</b><b>Mi</b><b>Do</b><b>Fr</b><b>Sa</b><b>So</b></div><div class="kt-tage">' + tage + '</div></div>';
	}

	const CLIPS = [
		['themen', 'Hell, Dunkel, INTER-Dunkel', 'Drei Darstellungen, dazu „System“',
			leiste('<span class="ms-wahl"><b></b><span>Hell</span><span>Dunkel</span><span>INTER</span></span>') +
			'<div class="ms-k" style="left:12px;top:36px;width:200px;height:166px">' + zeilen(6, [70, 90, 60, 85, 50, 75]) + '</div>' +
			'<div class="ms-k" style="left:222px;top:36px;width:136px;height:78px">' + zeilen(3, [80, 60, 70]) + '</div>' +
			'<div class="ms-k" style="left:222px;top:124px;width:136px;height:78px"><i class="ms-akzent"></i>' + zeilen(2, [70, 50]) + '</div>'],
		['kontext', 'Eigenes Rechtsklick-Menü', 'Passende Aktionen zur Zeile',
			leiste() +
			'<div class="ms-k ms-liste" style="left:12px;top:36px;width:346px;height:166px"><p class="ms-zl">KV 0950131/1</p><p class="ms-zl ms-zl--ziel">LV 0950468/2</p><p class="ms-zl">KV 0950275/1</p><p class="ms-zl">UV 0950713/3</p></div>' +
			'<ul class="ms-menue"><li><i></i>Geschäftsvorfall öffnen</li><li><i></i>Versicherungsschein öffnen</li><li><i></i>Vertragsnotiz anlegen</li><li><i></i>VS-Nr. kopieren</li></ul>' + zeiger],
		['einstellungen', 'Einstellungen', 'Aussehen, Widgets, KI, Tasten, Hilfe',
			'<div class="ms-dialog"><p class="ms-dialog-titel">Einstellungen</p><ul class="ms-seiten"><b></b><li>Allgemein</li><li>Account</li><li>Aussehen</li><li>Widgets</li><li>KI</li><li>Wegweiser</li><li>Tastenkombinationen</li><li>Hilfe</li></ul>' +
			'<div class="ms-pane"><p class="ms-feld">Darstellung</p><span class="ms-segmente"><i></i><i></i><i></i></span><p class="ms-feld">Hoher Kontrast</p><span class="ms-schalter"></span><p class="ms-feld">Mauszeiger</p>' + zeilen(1, [60]) + '</div></div>'],
		['kalender', 'Kalender', 'Zeitraum markieren, Tage zählen',
			'<div class="ms-k" style="left:12px;top:12px;width:346px;height:190px">' + kalender() +
			'<dl class="kt-ergebnis"><dt>Kalendertage</dt><dd>12</dd><dt>Werktage Mo–Fr</dt><dd>10</dd></dl></div>'],
		['notiz', 'Notizzettel', 'Persönlich, nur in diesem Tab',
			'<div class="ms-k" style="left:12px;top:12px;width:346px;height:190px"><p class="ms-titel">Notizzettel</p>' +
			'<p class="ms-text"><span>PBD: Wert im VS, Kopfdaten.</span><span class="ms-tippt">Rückfrage zu 0950468/2 offen</span></p><p class="ms-zaehler">56 / 5.000 Zeichen</p></div>'],
		['zoom', 'Zoom, global und je Kachel', 'Von 50 bis 200 Prozent',
			leiste('<span class="ms-zoom"><b>−</b><span class="ms-zoom-wert"><i>100 %</i><i>120 %</i></span><b>+</b></span>') +
			'<div class="ms-flaeche"><div class="ms-k" style="left:0;top:0;width:196px;height:150px">' + zeilen(5, [70, 90, 60, 85, 50]) + '</div>' +
			'<div class="ms-k ms-k--lokal" style="left:206px;top:0;width:124px;height:150px"><div class="ms-lokal">' + zeilen(4, [80, 60, 70, 50]) + '</div><span class="ms-lokal-wert">130 %</span></div></div>'],
		['plaetze', 'Mehrere Arbeitsplätze', 'Als Reiter, je Aufgabe ein Layout',
			leiste('<span class="ms-reiter"><b></b><span>Mein Arbeitsplatz</span><span>Prüfung</span><span>+</span></span>') +
			'<div class="ms-k ms-pk ms-pk--a">' + zeilen(5, [70, 90, 60, 85, 50]) + '</div><div class="ms-k ms-pk ms-pk--b">' + zeilen(3, [80, 60, 70]) + '</div><div class="ms-k ms-pk ms-pk--c">' + zeilen(3, [60, 90, 40]) + '</div>'],
		['kontrast', 'Hoher Kontrast', 'Klare Rahmen, kräftige Schrift',
			leiste('<span class="ms-hk">Hoher Kontrast<span class="ms-schalter"></span></span>') +
			'<div class="ms-k" style="left:12px;top:36px;width:200px;height:166px"><p class="ms-titel">Fehlerliste</p>' + zeilen(5, [70, 90, 60, 85, 50]) + '</div>' +
			'<div class="ms-k" style="left:222px;top:36px;width:136px;height:166px"><p class="ms-titel">Trend</p><span class="ms-balken"><i style="--h:50%"></i><i style="--h:80%"></i><i style="--h:60%"></i><i style="--h:90%"></i></span></div>']
	];

	document.querySelectorAll('[data-clips]').forEach((feld) => {
		CLIPS.forEach(([art, titel, text, bild], k) => {
			const clip = element('article', 'clip clip--' + art);
			clip.style.setProperty('--k', k);
			clip.innerHTML = '<div class="clip-bild" aria-hidden="true">' + bild + '</div>';
			clip.appendChild(element('h3', '', titel));
			clip.appendChild(element('p', '', text));
			feld.appendChild(clip);
		});
	});
})();
