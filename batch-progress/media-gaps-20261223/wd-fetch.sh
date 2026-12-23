#!/bin/bash
# QLever（Wikidata）下載：Spotify 藝人 ID（P1902）與專輯 ID（P2205），共用出口 IP 的查詢額度常被用光 → 每 2 分鐘重試
cd "$(dirname "$0")/wd"
Q1='PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX skos: <http://www.w3.org/2004/02/skos/core#> SELECT ?a ?s ?l WHERE { ?a wdt:P1902 ?s . { ?a rdfs:label ?l } UNION { ?a skos:altLabel ?l } FILTER(LANG(?l) IN ("en","zh","zh-tw","zh-hant","zh-hk","zh-cn","zh-hans","ja","ko","mul","de","fr","es","it","pt","sv","nl")) }'
Q2='PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> SELECT ?a ?s ?l ?p WHERE { ?a wdt:P2205 ?s . ?a rdfs:label ?l . FILTER(LANG(?l) IN ("en","zh","zh-tw","zh-hant","zh-hk","zh-cn","ja","ko","mul")) OPTIONAL { ?a wdt:P175 ?perf . ?perf wdt:P1902 ?p } }'
for name in artists albums; do
  [ "$name" = artists ] && Q="$Q1" || Q="$Q2"
  for i in $(seq 1 40); do
    code=$(curl -s -L -m 600 -o $name.tsv -w "%{http_code}" -H "Accept: text/tab-separated-values" --data-urlencode "query=$Q" "https://qlever.dev/api/wikidata")
    echo "$(date -u +%H:%M) $name try $i -> $code $(wc -l < $name.tsv)"
    [ "$code" = 200 ] && break
    sleep 150
  done
done
