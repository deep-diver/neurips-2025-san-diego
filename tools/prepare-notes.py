"""Print a session's source metadata to aid manual Korean commentary review."""
import json,sys
from pathlib import Path
for t in json.loads(Path('static/data/program.json').read_text())['talks']:
 if str(t['session'])+t['room'] in sys.argv[1:]:
  print(t['id'],t['title'],'\n',t['abstract'])
