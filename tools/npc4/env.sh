# after a sandbox restart: Playwright link + system libs + the static server (PID in /tmp/srv8765.pid; stop it with kill $(cat /tmp/srv8765.pid))
[ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
mkdir -p /tmp/nm4
(cd /workspace/work/pw && sudo -E npx playwright install-deps chromium > /tmp/deps.log 2>&1)
if ! curl -s -o /dev/null http://localhost:8765/index.html; then cd /workspace/work/gugong3d/repo && (python3 -m http.server 8765 > /tmp/srv.log 2>&1 & echo $! > /tmp/srv8765.pid); sleep 1; fi
echo "env ok, server pid $(cat /tmp/srv8765.pid)"
