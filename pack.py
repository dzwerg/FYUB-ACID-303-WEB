from pathlib import Path
from base64 import b64encode
from html import escape
read=lambda f:Path(f).read_text()
licenses='\n\n'.join(map(read,['LICENSE','dsp/License.txt','NOTICE']))
js='\n'.join(map(read,['synth.js','files.js','app.js']))
js=js.replace('BINARY',b64encode(Path('engine.wasm').read_bytes()).decode())
Path('index.html').write_text(read('ui.html').replace('NOTICES',escape(licenses))+'<script>\n"use strict";\n'+js+'\n</script></html>')
