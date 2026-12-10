#!/usr/bin/env python3
"""Turns the web index.html into the offline desktop page.
Usage: make-page.py <web index.html> <output index.html>"""
import sys
src, out = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()

def rep(a, b):
    global h
    if h.count(a) != 1:
        sys.exit('make-page.py: expected exactly one match for: ' + a[:70])
    h = h.replace(a, b)

CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: file: https:; font-src 'self' data:"
rep('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '<meta http-equiv="Content-Security-Policy" content="' + CSP + '">\n')
rep('<link href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600;7..72,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">', '<link rel="stylesheet" href="vendor/fonts/fonts.css">')
rep('https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css', 'vendor/katex/katex.min.css')
rep('https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js', 'vendor/marked.min.js')
rep('https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.1.6/purify.min.js', 'vendor/purify.min.js')
rep('https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js', 'vendor/highlight.min.js')
rep('https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js', 'vendor/katex/katex.min.js')
rep('Everything saves in this browser as you type.', 'Everything autosaves as you type, and Ctrl+S saves the note as a .md file.')
rep('<tr><td>Bold · italic · inline code</td>', '<tr><td>New · open · save · save as</td><td><kbd>Ctrl N</kbd> <kbd>Ctrl O</kbd> <kbd>Ctrl S</kbd> <kbd>Ctrl Shift S</kbd></td></tr>\n<tr><td>Bold · italic · inline code</td>')
rep('Documents are kept in this browser only.', 'Notes autosave between sessions; Ctrl+S writes them to a .md file.')
rep("r.onload=()=>{newDoc(f.name.replace(/\\.(md|markdown|txt)$/i,''),String(r.result).replace(/\\r\\n?/g,'\\n'));toast('Opened '+f.name)};",
    "r.onload=()=>{const text=String(r.result).replace(/\\r\\n?/g,'\\n'),p=B&&B.pathFor(f);if(p)return openPath({path:p,content:text});newDoc(f.name.replace(/\\.(md|markdown|txt)$/i,''),text);toast('Opened '+f.name)};")
rep("savedEl.textContent='Saved in this browser'}catch", "savedEl.textContent=B?'Autosaved':'Saved in this browser'}catch")
rep("  list();\n}\nconst snippet", "  list();mark();\n}\nconst snippet")
rep("if(mod(e)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return toast('Saved in this browser')}",
    "if(mod(e)&&e.key.toLowerCase()==='s'){e.preventDefault();if(B)return saveFile(e.shiftKey);save();return toast('Saved in this browser')}\n  if(B&&mod(e)&&!e.shiftKey&&e.key.toLowerCase()==='o'){e.preventDefault();return cmd('open')}\n  if(B&&mod(e)&&!e.shiftKey&&e.key.toLowerCase()==='n'){e.preventDefault();return newDoc()}")
rep("const mod=e=>e.ctrlKey||e.metaKey;", "const mod=e=>e.ctrlKey||e.metaKey;\nconst B=window.plainsight||null;")

BRIDGE = open(__file__.replace('make-page.py', 'bridge.js'), encoding='utf-8').read()
rep("/* ---------- start ---------- */", BRIDGE + "/* ---------- start ---------- */")
open(out, 'w', encoding='utf-8').write(h)
print('Wrote', out)
