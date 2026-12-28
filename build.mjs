import {build} from 'esbuild'
import {copyFile} from 'node:fs/promises'
await build({entryPoints:['src/main.jsx'],outfile:'docs/app.js',bundle:true,minify:true,legalComments:'inline',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','__SHARED__':'true'}})
await copyFile('src/globals.css','docs/app.css')

import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const digest=createHash('sha256')
for(const file of ['docs/app.js','docs/app.css']) digest.update(await readFile(file))
const release=digest.digest('hex').slice(0,12)
for(const path of ['docs/index.html','docs/sw.js']){
 const source=await readFile(path,'utf8')
 await writeFile(path,source.replace(/\.\/app\.(js|css)(?:\?v=[a-f0-9]+)?/g,'./app.$1?v='+release))
}
