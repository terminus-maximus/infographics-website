
Starting ASTRO

cd /Users/danfoster01/Documents/Websites/terminusmaximus
npm run dev


http://localhost:4321



~/make_thumbnails.sh

~/make_web_images.sh


- GIT, SHORT VERSION

cd /Users/danfoster01/Documents/Websites/terminusmaximus

git switch main
git pull --ff-only

git add .
git commit -m "Replay JSON "
git push origin main




-- GIT, LONG VERSION

cd /Users/danfoster01/Documents/Websites/terminusmaximus

git remote -v
git switch main
git pull --ff-only
git status --short

git add .
git diff --cached

git commit -m "Lucius homepage"
git push origin main




Replay Library

cd /Users/danfoster01/Documents/Websites/ReplayLibrary

python3 -m streamlit run app.py --server.port 8501

http://localhost:8501



Old GIT:
git add . && git commit -m "Replay Library JSON update" && git push


--
CAT TIMER

(
  next=$((SECONDS + 180))
  while true; do
    sleep "$((next - SECONDS))"
    next=$((next + 180))
    for i in 1 2 3; do
      afplay /System/Library/Sounds/Glass.aiff
    done
  done
)

---
CAT TIMER with VISUAL BAR

(
  interval=180
  width=30
  filling=1
  next=$((SECONDS + interval))

  while true; do
    remaining=$((next - SECONDS))

    if (( remaining <= 0 )); then
      osascript -e 'beep 3' &
      filling=$((1 - filling))
      next=$((SECONDS + interval))
      remaining=$interval
    fi

    if (( filling )); then
      label="Filling"
      filled=$(( width * (interval - remaining) / interval ))
    else
      label="Draining"
      filled=$(( (width * remaining + interval - 1) / interval ))
    fi

    bar=""
    for (( i=0; i<width; i++ )); do
      if (( i < filled )); then
        bar+="█"
      else
        bar+="░"
      fi
    done

    printf '\r%-8s %s  %d:%02d until chime ' \
      "$label" "$bar" "$((remaining / 60))" "$((remaining % 60))"
    sleep 1
  done
)