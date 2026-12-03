import path from 'node:path';
import { checkRetainedSocial, captureSocialBuild, checkBuiltSocial } from './lib/social-images.mjs';
const args=process.argv.slice(2), value=flag=>args[args.indexOf(flag)+1];
const root=path.resolve(args.includes('--root')?value('--root'):'.');
try {
  let result;
  if(args.includes('--capture')) {
    if(!args.includes('--build')) throw new Error('Capture requires --build <prepared-build-directory>.');
    result=await captureSocialBuild(root,path.resolve(value('--build')));
  } else if(args.includes('--check-built')) {
    if(!args.includes('--build')) throw new Error('Built check requires --build <build-directory>.');
    result=await checkBuiltSocial(root,path.resolve(value('--build')));
  } else result=await checkRetainedSocial(root,{allowPreparation:process.env.TM_SOCIAL_PREPARE==='1'});
  console.log(JSON.stringify(result));
} catch(error) {console.error(error.message);process.exitCode=1;}
