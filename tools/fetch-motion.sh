#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p tmp/gait
for name in 07 07_01 07_02 07_05 07_07 07_08 07_10 \
  08 08_01 08_02 08_04 08_06 08_08 16 16_15 16_16 16_21 16_22 \
  35 35_01 35_02 35_05 35_09 35_12 39 39_02 39_07 39_10 18 18_08 19 19_08; do
 sub=${name%%_*}
 ext=asf
 if [[ $name != $sub ]];then ext=amc;fi
 if [ ! -s "tmp/gait/$name.$ext" ]; then
 curl --max-time 60 -fsSL "https://mocap.cs.cmu.edu/subjects/$sub/$name.$ext" -o "tmp/gait/$name.$ext.part"
 mv "tmp/gait/$name.$ext.part" "tmp/gait/$name.$ext"
 fi
 wc -c "tmp/gait/$name.$ext"
done
