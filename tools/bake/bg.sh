#!/bin/bash
# nohup wrapper: bash bg.sh NAME (env as run.sh) — records PID in /tmp/bg_NAME.pid
cd /workspace/work/gugong3d/repo-bake/tools/bake
nohup env VIEWS="$VIEWS" TAG="$TAG" URLQ="$URLQ" Q="$Q" ROOT="$ROOT" PORT="$PORT" bash run.sh $1 > /tmp/bg_$1.out 2>&1 &
echo $! > /tmp/bg_$1.pid; echo started $!
