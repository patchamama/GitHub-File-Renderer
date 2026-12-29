// The words of the whole example in three languages. The person's choice is kept; before that, the browser's language counts.
const WORDS = {
  en: { devices: 'Devices', devicesText: 'What this device can give to a web page. Each part asks for permission when you press its button.', start: 'Start', stop: 'Stop', none: 'This device or browser does not have it.', refused: 'Permission was refused.', camera: 'Camera', where: 'Position (GPS)', motion: 'Movement', compass: 'Compass', bluetooth: 'Bluetooth', mouse: 'Mouse', keyboard: 'Keyboard', screen: 'Screen', mouseText: 'Move, press, drag the ball into the ring and turn the wheel.', keyText: 'Press any key.', inRing: 'It is in the ring', north: 'North is at {0}°', pick: 'Choose a device', within: 'within {0} m', menu: 'Menu', views: 'Views', gallery: 'Gallery', notes: 'Notes', games: 'Games', title: 'One place, three times of day', intro: 'A small website with several pages, a menu, pictures, styles, scripts and games. All of it is read from a folder of a repository.', morning: 'Morning', noon: 'Noon', evening: 'Evening', noteText: 'What you write stays on this device, also without a network.', yourNote: 'Your note', kept: 'Kept on this device.', language: 'Language',
    gamesText: 'They are played here, without a network.', ttt: 'Tic-tac-toe', chess: 'Chess', draughts: 'Draughts', tttText: 'Three in a row, against the computer or in two', chessText: 'Against Stockfish, from beginner to master', draughtsText: 'English, Spanish or international rules',
    again: 'New game', opponent: 'Opponent', two: 'Two players', easy: 'Easy', medium: 'Medium', hard: 'Hard', first: 'You play', begin: 'First', second: 'Second', turn: '{0} to play', youTurn: 'Your turn', thinking: 'The computer is thinking…', wins: '{0} wins', youWin: 'You win', youLose: 'The computer wins', draw: 'It is a draw', score: 'Won {0} · Drawn {1} · Lost {2}',
    level: 'Level', levels: ['Beginner', 'Learner', 'Casual', 'Club', 'Strong club', 'Expert', 'Master', 'Full strength'], colour: 'Your side', white: 'White', black: 'Black', random: 'Random', board: 'Board', pieces: 'Pieces', wood: 'Wood', green: 'Green', blue: 'Blue', grey: 'Grey', contrast: 'High contrast', classic: 'Classic', glyph: 'Printed', letters: 'Letters', flat: 'Flat', crown: 'Turned wood', coords: 'Coordinates', hints: 'Show the possible moves', flip: 'Turn the board', undo: 'Take back', hint: 'Hint', copy: 'Copy the game', copied: 'Copied', check: 'Check', mate: 'Checkmate', stale: 'Stalemate', third: 'The position was repeated three times', few: 'Too few pieces to win', fifty: 'Fifty moves without progress', promote: 'The pawn becomes', simple: 'Stockfish could not start here; a simpler player takes its place.', engine: 'Engine: Stockfish 10', settings: 'Settings', moves: 'Moves', rules: 'Rules', english: 'English', spanish: 'Spanish', international: 'International', rEnglish: '8 × 8. Men capture forward only; kings move one square.', rSpanish: '8 × 8. Men capture forward only; kings fly, and the largest capture is compulsory.', rInternational: '10 × 10. Men also capture backwards; kings fly, and the largest capture is compulsory.', must: 'You have to capture', cell: 'Square {0}', empty: 'empty' },
  es: { devices: 'Dispositivos', devicesText: 'Lo que este dispositivo puede dar a una página web. Cada parte pide permiso al pulsar su botón.', start: 'Empezar', stop: 'Parar', none: 'Este dispositivo o navegador no lo tiene.', refused: 'Se denegó el permiso.', camera: 'Cámara', where: 'Posición (GPS)', motion: 'Movimiento', compass: 'Brújula', bluetooth: 'Bluetooth', mouse: 'Ratón', keyboard: 'Teclado', screen: 'Pantalla', mouseText: 'Mueve, pulsa, arrastra la bola al aro y gira la rueda.', keyText: 'Pulsa cualquier tecla.', inRing: 'Está en el aro', north: 'El norte está a {0}°', pick: 'Elegir un dispositivo', within: 'con un margen de {0} m', menu: 'Menú', views: 'Vistas', gallery: 'Galería', notes: 'Notas', games: 'Juegos', title: 'Un lugar, tres momentos del día', intro: 'Un sitio pequeño con varias páginas, menú, imágenes, estilos, scripts y juegos. Todo se lee de una carpeta de un repositorio.', morning: 'Mañana', noon: 'Mediodía', evening: 'Atardecer', noteText: 'Lo que escribas queda en este dispositivo, también sin conexión.', yourNote: 'Tu nota', kept: 'Guardada en este dispositivo.', language: 'Idioma',
    gamesText: 'Se juegan aquí, sin conexión.', ttt: 'Tres en raya', chess: 'Ajedrez', draughts: 'Damas', tttText: 'Contra el ordenador o entre dos', chessText: 'Contra Stockfish, de principiante a maestro', draughtsText: 'Reglas inglesas, españolas o internacionales',
    again: 'Partida nueva', opponent: 'Rival', two: 'Dos jugadores', easy: 'Fácil', medium: 'Medio', hard: 'Difícil', first: 'Juegas', begin: 'Primero', second: 'Segundo', turn: 'Juega {0}', youTurn: 'Te toca', thinking: 'El ordenador está pensando…', wins: 'Gana {0}', youWin: 'Ganaste', youLose: 'Gana el ordenador', draw: 'Tablas', score: 'Ganadas {0} · Empatadas {1} · Perdidas {2}',
    level: 'Nivel', levels: ['Principiante', 'Aprendiz', 'Aficionado', 'Club', 'Club fuerte', 'Experto', 'Maestro', 'Toda la fuerza'], colour: 'Tu bando', white: 'Blancas', black: 'Negras', random: 'Al azar', board: 'Tablero', pieces: 'Piezas', wood: 'Madera', green: 'Verde', blue: 'Azul', grey: 'Gris', contrast: 'Mucho contraste', classic: 'Clásicas', glyph: 'De imprenta', letters: 'Letras', flat: 'Planas', crown: 'De madera', coords: 'Coordenadas', hints: 'Mostrar las jugadas posibles', flip: 'Girar el tablero', undo: 'Deshacer', hint: 'Pista', copy: 'Copiar la partida', copied: 'Copiada', check: 'Jaque', mate: 'Jaque mate', stale: 'Ahogado', third: 'La posición se repitió tres veces', few: 'No quedan piezas para ganar', fifty: 'Cincuenta jugadas sin avance', promote: 'El peón se convierte en', simple: 'Stockfish no pudo iniciarse aquí; juega en su lugar un rival más sencillo.', engine: 'Motor: Stockfish 10', settings: 'Ajustes', moves: 'Jugadas', rules: 'Reglas', english: 'Inglesas', spanish: 'Españolas', international: 'Internacionales', rEnglish: '8 × 8. Los peones capturan solo hacia delante; la dama avanza una casilla.', rSpanish: '8 × 8. Los peones capturan solo hacia delante; la dama vuela y es obligatoria la captura mayor.', rInternational: '10 × 10. Los peones capturan también hacia atrás; la dama vuela y es obligatoria la captura mayor.', must: 'Tienes que capturar', cell: 'Casilla {0}', empty: 'vacía' },
  de: { devices: 'Geräte', devicesText: 'Was dieses Gerät einer Webseite geben kann. Jeder Teil fragt um Erlaubnis, wenn du seinen Knopf drückst.', start: 'Starten', stop: 'Beenden', none: 'Dieses Gerät oder dieser Browser hat das nicht.', refused: 'Die Erlaubnis wurde verweigert.', camera: 'Kamera', where: 'Position (GPS)', motion: 'Bewegung', compass: 'Kompass', bluetooth: 'Bluetooth', mouse: 'Maus', keyboard: 'Tastatur', screen: 'Bildschirm', mouseText: 'Bewege, drücke, zieh den Ball in den Ring und dreh das Rad.', keyText: 'Drücke eine Taste.', inRing: 'Er ist im Ring', north: 'Norden liegt bei {0}°', pick: 'Gerät wählen', within: 'auf {0} m genau', menu: 'Menü', views: 'Ansichten', gallery: 'Galerie', notes: 'Notizen', games: 'Spiele', title: 'Ein Ort, drei Tageszeiten', intro: 'Eine kleine Website mit mehreren Seiten, Menü, Bildern, Stilen, Skripten und Spielen. Alles wird aus einem Ordner eines Repositorys gelesen.', morning: 'Morgen', noon: 'Mittag', evening: 'Abend', noteText: 'Was du schreibst, bleibt auf diesem Gerät, auch ohne Netz.', yourNote: 'Deine Notiz', kept: 'Auf diesem Gerät gespeichert.', language: 'Sprache',
    gamesText: 'Sie werden hier gespielt, auch ohne Netz.', ttt: 'Tic-Tac-Toe', chess: 'Schach', draughts: 'Dame', tttText: 'Gegen den Computer oder zu zweit', chessText: 'Gegen Stockfish, vom Anfänger bis zum Meister', draughtsText: 'Englische, spanische oder internationale Regeln',
    again: 'Neues Spiel', opponent: 'Gegner', two: 'Zwei Spieler', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', first: 'Du spielst', begin: 'Zuerst', second: 'Als Zweiter', turn: '{0} ist am Zug', youTurn: 'Du bist am Zug', thinking: 'Der Computer denkt nach …', wins: '{0} gewinnt', youWin: 'Du gewinnst', youLose: 'Der Computer gewinnt', draw: 'Unentschieden', score: 'Gewonnen {0} · Unentschieden {1} · Verloren {2}',
    level: 'Stufe', levels: ['Anfänger', 'Lernende', 'Gelegentlich', 'Verein', 'Starker Verein', 'Experte', 'Meister', 'Volle Stärke'], colour: 'Deine Seite', white: 'Weiß', black: 'Schwarz', random: 'Zufällig', board: 'Brett', pieces: 'Figuren', wood: 'Holz', green: 'Grün', blue: 'Blau', grey: 'Grau', contrast: 'Hoher Kontrast', classic: 'Klassisch', glyph: 'Gedruckt', letters: 'Buchstaben', flat: 'Flach', crown: 'Aus Holz', coords: 'Koordinaten', hints: 'Mögliche Züge zeigen', flip: 'Brett drehen', undo: 'Zurücknehmen', hint: 'Tipp', copy: 'Partie kopieren', copied: 'Kopiert', check: 'Schach', mate: 'Schachmatt', stale: 'Patt', third: 'Die Stellung kam dreimal vor', few: 'Zu wenig Figuren zum Gewinnen', fifty: 'Fünfzig Züge ohne Fortschritt', promote: 'Der Bauer wird zu', simple: 'Stockfish konnte hier nicht starten; ein einfacherer Gegner spielt.', engine: 'Engine: Stockfish 10', settings: 'Einstellungen', moves: 'Züge', rules: 'Regeln', english: 'Englisch', spanish: 'Spanisch', international: 'International', rEnglish: '8 × 8. Steine schlagen nur vorwärts; Damen ziehen ein Feld.', rSpanish: '8 × 8. Steine schlagen nur vorwärts; Damen fliegen, und der größte Schlag ist Pflicht.', rInternational: '10 × 10. Steine schlagen auch rückwärts; Damen fliegen, und der größte Schlag ist Pflicht.', must: 'Du musst schlagen', cell: 'Feld {0}', empty: 'leer' },
}
const keep = {
  get(k, or) { try { const v = JSON.parse(localStorage.getItem('views-' + k)); return v ?? or } catch { return or } },
  set(k, v) { try { localStorage.setItem('views-' + k, JSON.stringify(v)) } catch { /* private window */ } },
}
let lang = keep.get('lang', (navigator.language || 'en').slice(0, 2))
if (!WORDS[lang]) lang = 'en'
const say = (k, ...a) => a.reduce((s, x, i) => s.replace(`{${i}}`, x), WORDS[lang][k])
const spoken = []   // what each page has to write again in another language
function speak() {
  document.documentElement.lang = lang
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = say(e.dataset.t) })
  document.querySelectorAll('[data-label]').forEach((e) => { e.setAttribute('aria-label', say(e.dataset.label)) })
  const h = document.querySelector('h1')   // the window is called like the page that is open
  if (h) document.title = h.textContent
  spoken.forEach((f) => f())
}
document.addEventListener('DOMContentLoaded', () => {
  const s = document.getElementById('lang')
  s.value = lang
  s.addEventListener('change', () => { lang = s.value; keep.set('lang', lang); speak() })
  document.getElementById('menu').addEventListener('click', (e) => { e.currentTarget.setAttribute('aria-expanded', String(document.getElementById('nav').classList.toggle('open'))) })
  speak()
})
/** A row of a form that is remembered: setting('chess-level', 'level', [['0', 'easy']...], '0') */
function setting(box, key, label, list, first, change) {
  const l = document.createElement('label'), t = document.createElement('span'), s = document.createElement('select')
  t.dataset.t = label
  list().forEach(([v]) => s.append(new Option('', v)))
  s.value = keep.get(key, first)
  if (s.selectedIndex < 0) s.value = first
  s.addEventListener('change', () => { keep.set(key, s.value); change() })
  spoken.push(() => list().forEach(([, w], i) => { s.options[i].textContent = w }))
  l.append(t, s)
  box.append(l)
  return s
}
function tick(box, key, label, first, change) {
  const l = document.createElement('label'), t = document.createElement('span'), c = document.createElement('input')
  l.className = 'tick'; c.type = 'checkbox'; c.checked = keep.get(key, first); t.dataset.t = label
  c.addEventListener('change', () => { keep.set(key, c.checked); change() })
  l.append(c, t)
  box.append(l)
  return c
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
/** Won, drawn and lost against the computer, for each game */
function result(game, how) { const s = keep.get('score-' + game, [0, 0, 0]); if (how !== undefined) { s[how]++; keep.set('score-' + game, s) } return say('score', ...s) }
