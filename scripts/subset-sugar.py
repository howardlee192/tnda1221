"""Build local Web fonts from Swei Spring Sugar CJK TC (fonttools + brotli)."""
from pathlib import Path
from fontTools import subset

root = Path(__file__).resolve().parents[1]
weights = {'Regular':400, 'Bold':700, 'Medium':500, 'SemiBold':600,
           'ExtraLight':200, 'Light':300, 'Black':900}
text = ''.join(p.read_text() for p in (root / 'src').rglob('*.tsx'))
chars = set(range(32,127)) | {ord(c) for c in text if ord(c) >= 160}
for style, weight in weights.items():
    source = root / 'fonts.local' / f'SweiSpringSugarCJKtc-{style}.ttf'
    options = subset.Options()
    options.name_IDs = ['*']
    font = subset.load_font(str(source), options)
    assert font['name'].getDebugName(6) == source.stem
    print(style, font['name'].getDebugName(5), 'missing:', ''.join(map(chr,sorted(chars-set(font.getBestCmap())))), flush=True)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=chars)
    subsetter.subset(font)
    # Some static files share the same OS/2 weight. Map the named cuts explicitly.
    font['OS/2'].usWeightClass = weight
    font.flavor = 'woff2'
    name = 'sugar' if weight == 400 else f'sugar-{weight}'
    font.save(root / 'public' / 'fonts' / (name + '.woff2'))
    font.close()
