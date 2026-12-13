# src/index.src.html + src/core.js -> index.html (tek dosya)
s = open('src/index.src.html', encoding='utf-8').read()
open('index.html', 'w', encoding='utf-8').write(s.replace('/*CORE*/', open('src/core.js', encoding='utf-8').read()))
