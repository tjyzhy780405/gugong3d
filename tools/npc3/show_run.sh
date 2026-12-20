#!/bin/bash
cd /workspace/work/gugong3d/tools/npc3
S='[["jrg_chenxing",547.5,[93.4,2.5,-729.5],[93.4,1.5,-738]],["qqm_tingzheng",520,[0,2.4,-587],[0,2.0,-618]],["yxd_songshan",680,[-103.5,1.7,-666.5],[-106.5,1.0,-675.5]],["yhy_huafei",890,[-36.5,1.7,-845.5],[-30,1.2,-847.5]],["yxg_sing",870,[148.2,1.7,-716],[148.2,1.3,-721]],["qad_shangxiang",920,[3.2,2.0,-882],[0,0.8,-888.6]],["jrg_anqin",1320,[94.6,2.4,-752.2],[97.6,1.2,-756.2]],["dageng_night",1395,[63.7,1.7,-733.5],[63.7,1.3,-740]],["yxd_fanpai",1120,[-108.6,2.5,-678.2],[-108.6,1.8,-684.2]]]'
PRE="const SHOTS = '$S';" VW=1000 VH=640 Q=mid SHOTS=/workspace/work/shots/npc3/show JOB=npc3/t_show.js PORT=8770 TMO=900 bash lt.sh show
echo ALLDONE > /tmp/show.done
