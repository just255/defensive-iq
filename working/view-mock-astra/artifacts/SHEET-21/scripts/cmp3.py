from PIL import Image, ImageDraw, ImageFont
f = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 26)
rows = ('air', 'rf', 'lf', 'side')
for lv in ('mlb', 'youth'):
    old = Image.open(f'build-20/shots/cmp-{lv}.png'); H = old.size[1] // 4
    W = 800; keep = (0, 1, 3); out = Image.new('RGB', (W * 3, H * len(keep) + 44), 'white'); d = ImageDraw.Draw(out)
    for c, t in enumerate(('Live now (circle)', 'Last pictures (point in center)', 'New (rounded)')): d.text((c * W + 16, 5), t, 'black', font=f)
    for j, r in enumerate(keep):
        for c in (0, 1): out.paste(old.crop((c * W, r * H, c * W + W, r * H + H)), (c * W, 44 + j * H))
        out.paste(Image.open(f'build-20/shots/wallround-{lv}-{rows[r]}.png').convert('RGB').resize((W, H)), (2 * W, 44 + j * H))
    out.save(f'artifacts/SHEET-21/round-{lv}.png')
