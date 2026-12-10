import json, csv
from pathlib import Path
data=json.load(open('SVHN_game.json'))
def combine(record):
    items=record['evidence']
    result=''.join(i['top5'][0]['label'] for i in items)
    if result!='307017':return 0
    return min(i['target_score'] for i in items)
success=sorted((r for r in data if combine(r)>0), key=combine,reverse=True)
assert success
winner=success[0]
print(len(success),winner['id'],combine(winner),[round(a['target_score'],6) for a in winner['evidence']])
Path('SVHN_共同命中.json').write_text(json.dumps(success,indent=2))
