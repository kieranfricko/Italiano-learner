import {build} from 'esbuild'
import {copyFile,mkdir,cp} from 'node:fs/promises'
const sync=process.argv.includes('--sync')
const dir=sync?'cloud':'docs'
if(sync)await cp('docs',dir,{recursive:true})
await build({entryPoints:['src/main.jsx'],outfile:dir+'/app.js',bundle:true,minify:true,legalComments:'inline',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','__SHARED__':String(sync)}})
await copyFile('src/globals.css',dir+'/app.css')
