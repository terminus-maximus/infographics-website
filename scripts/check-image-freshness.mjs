import path from 'node:path';
import { checkArtwork, initializeArtwork, recordArtworkFamily } from './lib/image-freshness.mjs';
const args=process.argv.slice(2), value=flag=>args[args.indexOf(flag)+1];
const root=path.resolve(args.includes('--root')?value('--root'):'.');
try {
  let result;
  if(args.includes('--initialize')) {
    if(!args.includes('--reviewed') || !args.includes('--evidence')) throw new Error('Initial baseline requires --reviewed --evidence <approved-release>.');
    result=await initializeArtwork(root,value('--evidence'));
  } else if(args.includes('--record-family')) {
    if(!args.includes('--reviewed') || !args.includes('--note')) throw new Error('Recording a family requires --reviewed --note <review-evidence>.');
    result=await recordArtworkFamily(root,value('--record-family'),value('--note'));
  } else result=await checkArtwork(root);
  console.log(JSON.stringify(result));
} catch(error) { console.error(error.message);process.exitCode=1; }
