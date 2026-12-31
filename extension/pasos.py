"""pasos.py CAPTURAS SALIDA: los GIF que enseñan a poner la extensión, con capturas reales de chrome://extensions (tests/pasos.mjs)."""
import site, sys
site.getusersitepackages() in sys.path or sys.path.append(site.getusersitepackages())
from PIL import Image, ImageDraw, ImageFont
C, O = sys.argv[1:3]; W, B, H = 640, 44, 320; F = lambda n, s: ImageFont.truetype('C:/Windows/Fonts/' + n, s); f = F('segoeui.ttf', 15); fb = F('segoeuib.ttf', 19); fk = F('seguisym.ttf', 19); fs = F('segoeui.ttf', 12)
U = 'chrome://extensions'


def cursor(d, x, y, press=False):
    if press: d.ellipse([x - 15, y - 15, x + 15, y + 15], outline='#e8710a', width=3)
    d.polygon([(x, y), (x, y + 18), (x + 4, y + 14), (x + 8, y + 21), (x + 11, y + 20), (x + 8, y + 13), (x + 13, y + 13)], fill='black', outline='white')


def frame(page, n, text=U, caret=False, at=None, press=False, file=None):
    c = Image.new('RGB', (W, B + H), '#dfe3ea'); c.paste(page, (0, B)); d = ImageDraw.Draw(c, 'RGBA')
    d.rounded_rectangle([84, 7, W - 14, B - 7], 15, fill='white'); d.text((100, 12), text + ('|' if caret else ''), font=f, fill='#202124')
    for k, x in enumerate((18, 40, 62)): d.ellipse([x - 5, B // 2 - 5, x + 5, B // 2 + 5], fill='#aab2bf')
    if file:
        x, y = file; d.rounded_rectangle([x - 26, y - 34, x + 26, y + 26], 5, fill='#fff7dc', outline='#b98b00', width=2); d.line([(x, y - 34), (x, y + 2)], fill='#b98b00', width=3); d.rectangle([x - 5, y + 2, x + 5, y + 12], outline='#b98b00', width=2); d.text((x - 32, y + 28), 'chrome.zip', font=fs, fill='#202124', stroke_width=2, stroke_fill='white'); at = (x + 8, y + 6)
    if at: cursor(d, *at, press)
    d.ellipse([10, B + H - 42, 42, B + H - 10], fill='#1d5fd1'); t = str(n); ft = fk if t == '✓' else fb; d.text((26, B + H - 26), t, font=ft, fill='white', anchor='mm')
    return c


for g, code in (('en', 'en'), ('es', 'es'), ('de', 'de'), ('it', 'it'), ('pt', 'pt-BR'), ('fr', 'fr')):
    P = [Image.open(f'{C}/{code}-{k}.png').convert('RGB').resize((W, round(500 * W / 960)), Image.LANCZOS).crop((0, 0, W, H)) for k in (1, 2, 3, 4)]
    blank = Image.new('RGB', (W, H), 'white'); L = [(frame(blank, 1, '', True), 700)]
    for k in range(3, len(U) + 1, 4): L.append((frame(blank, 1, U[:k], True), 110))
    L += [(frame(blank, 1, U, True), 500), (frame(P[0], 1), 900)]
    x, y = round(935 * W / 960), B + round(28 * W / 960)
    for k in range(1, 6): L.append((frame(P[0], 1, at=(round(360 + (x - 360) * k / 5), round(250 + (y - 250) * k / 5))), 90))
    L += [(frame(P[0], 1, at=(x, y), press=True), 500), (frame(P[1], 1, at=(x, y)), 1300)]
    for k in range(0, 7): L.append((frame(P[1] if k < 2 else P[2], 2, file=(round(40 + 270 * k / 6), round(B + H - 50 - 90 * k / 6))), 130 if k < 6 else 1400))
    L.append((frame(P[3], '✓'), 3200))
    s = Image.new('RGB', (W, (B + H) * 4)); [s.paste(L[k][0], (0, (B + H) * j)) for j, k in enumerate((5, -12, -3, -1))]
    pal = s.quantize(48, method=Image.Quantize.MEDIANCUT); q = [i.quantize(palette=pal, dither=Image.Dither.NONE) for i, _ in L]
    q[0].save(f'{O}/steps-{g}.gif', save_all=True, append_images=q[1:], duration=[t for _, t in L], loop=0, optimize=True, disposal=1)
