import glob, json, re
words=set()
for path in glob.glob('/usr/share/dict/*'):
    try:
        for line in open(path, encoding='utf-8', errors='ignore'):
            w=line.strip().lower()
            if re.fullmatch(r'[a-z]{5}', w):
                words.add(w)
    except OSError:
        pass
words.update('lucky truck water light night right world great small large happy money power plant earth heart stone river ocean music phone table chair bread dream green sleep sweet fleet sheet sheep creep breed speed crane slate trace crate least stare arise raise irate audio adieu ouija later alter alert slant grant brand stand grand bland gland flake flame blame frame shame stake snake shake quake bravo delta tango mango lemon melon berry peach grape apple olive onion honey sugar candy cocoa queue eerie radio video piano gypsy psalm gnome knelt wrath xylem zebra jazzy fuzzy dizzy fizzy hazel waltz blitz glitz fjord lymph nymph glyph crypt pygmy lynx onyx frost carol'.split())
words=sorted(words)
assert 'lucky' in words and 'truck' in words and len(words)>10000, len(words)
open('words.json','w').write(json.dumps({'words':' '.join(words)}))
print(len(words))
