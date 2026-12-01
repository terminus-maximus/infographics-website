#!/usr/bin/env python3
"""Hold the replay workers' actual flock throughout a complete scoped transaction."""
import argparse, subprocess, sys, time
from pathlib import Path
REPO=Path(__file__).resolve().parents[1]
REPLAYS=REPO.parent/'ReplayLibrary'
sys.path.insert(0,str(REPLAYS))
from src.replay_supervisor import SupervisorRunLock, ConcurrentRunError

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--wait-seconds',type=int,default=0);parser.add_argument('command',nargs=argparse.REMAINDER);args=parser.parse_args()
    command=args.command[1:] if args.command[:1]==['--'] else args.command
    if not command: parser.error('Provide a command after --')
    deadline=time.monotonic()+min(max(args.wait_seconds,0),1800)
    while True:
        lock=SupervisorRunLock(REPLAYS/'data/staging/supervisor/supervisor.lock')
        try: lock.__enter__()
        except ConcurrentRunError:
            if time.monotonic()>=deadline: print('DEFERRED: shared site/replay release lock is busy',file=sys.stderr);return 75
            time.sleep(min(15,deadline-time.monotonic()));continue
        try: return subprocess.run(command,cwd=REPO,check=False).returncode
        finally: lock.__exit__(None,None,None)
if __name__=='__main__': sys.exit(main())
