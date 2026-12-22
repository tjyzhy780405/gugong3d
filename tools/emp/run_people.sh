#!/bin/bash
# usage: PEOPLEF=file NAME=x bash run_people.sh → /workspace/work/shots/people/$NAME, /tmp/lt_$NAME.json
cd /workspace/work/gugong3d/repo/tools/emp
PEOPLE=$(tr -d "\n" < ${PEOPLEF}); PRE="const PEOPLE = '$PEOPLE';" VW=${VW:-1000} VH=${VH:-640} Q=${Q:-mid} SHOTS=/workspace/work/shots/people/${NAME} JOB=t_people.js PORT=${PORT:-8796} TMO=${TMO:-2400} URLQ="${URLQ:-}" bash lt.sh ${NAME}
