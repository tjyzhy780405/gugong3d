#!/bin/bash
cd /workspace/work/gugong3d/repo/tools/chars
KNS="zhenhuan:甄嬛" SUF=_v2 bash run_close2.sh
LIST='[{"name":"zh_sit_b","who":"甄嬛","day":2,"t":"12:30","dist":2.4,"h":1.5,"az":60,"lookY":0.8},{"name":"zh_walk","who":"甄嬛","day":1,"t":"10:35","want":"walk","scan":60,"dist":3,"h":1.6,"az":-30,"lookY":1.0}]' NAME=scene3 PORT=8809 bash run_scene.sh
echo ALLDONE
