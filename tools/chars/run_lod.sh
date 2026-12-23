#!/bin/bash
cd /workspace/work/gugong3d/repo/tools/chars
LIST='[{"who":"甄嬛","day":2,"t":"12:30"},{"who":"华妃","day":2,"t":"12:50"},{"who":"苏培盛","day":3,"t":"15:25"}]' PRE="const LIST = '[{\"who\":\"甄嬛\",\"day\":2,\"t\":\"12:30\"},{\"who\":\"华妃\",\"day\":2,\"t\":\"12:50\"},{\"who\":\"苏培盛\",\"day\":3,\"t\":\"15:25\"}]';" VW=480 VH=300 Q=low JOB=t_lod.js PORT=8808 TMO=1500 bash lt.sh lod
echo ALLDONE
