# usage: bash run.sh name1 name2 ...   (4 at a time; skips a name whose png exists)
run(){ [ -f "$1.png" ] && return; cmd //c "codex.cmd exec -s workspace-write --skip-git-repo-check -C . -" < "$1.ask" > "$1.log" 2>&1; }
set -- "$@"; while [ $# -gt 0 ]; do for i in 1 2 3 4; do [ $# -gt 0 ] && { run "$1" & shift; }; done; wait; done
