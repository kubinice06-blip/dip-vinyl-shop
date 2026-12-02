# 主線補查：把 facts 追加進研究稿。python3 addfacts.py <research.json> <patch.json>
# patch = [{"key":…, "facts":[{text,src,block}], "coverage":{…可選}, "note":"可選，附加到 notes"}]
import json,sys
f,p=sys.argv[1],sys.argv[2]; d=json.load(open(f)); m={x['key']:x for x in d}
for e in json.load(open(p)):
    x=m[e['key']]
    for fa in e.get('facts',[]): fa['text']='【主線補查】'+fa['text']; x['facts'].append(fa)
    x['coverage'].update(e.get('coverage',{}))
    if e.get('note'): x['notes']=(x.get('notes','')+' 【主線】'+e['note']).strip()
    print('✓',e['key'],len(e.get('facts',[])))
json.dump(d,open(f,'w'),ensure_ascii=False,indent=1)
