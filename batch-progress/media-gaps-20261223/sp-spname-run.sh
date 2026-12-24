#!/bin/bash
# 12-24：ListenBrainz 斷線時每 3 分鐘探一次（最多 2 小時），通了就分兩份跑 sp-lb --spname
cd "$(dirname "$0")"
for i in $(seq 1 40); do
  c=$(curl -s -m 30 -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '[{"artist_name":"Radiohead","release_name":"OK Computer","track_name":"Airbag"}]' https://labs.api.listenbrainz.org/spotify-id-from-metadata/json)
  echo "$(date -u +%H:%M:%S) probe $i http $c"
  if [ "$c" = 200 ]; then
    node sp-lb.mjs --spname --shard=0/2 > sp-lb-spname0.log 2>&1 & node sp-lb.mjs --spname --shard=1/2 > sp-lb-spname1.log 2>&1 & wait
    echo "$(date -u +%H:%M:%S) spname finished"; exit 0
  fi
  sleep 180
done
echo "gave up"
