import {build} from 'esbuild'
import {copyFile} from 'node:fs/promises'
await build({entryPoints:['src/main.jsx'],outfile:'docs/app.js',bundle:true,minify:true,legalComments:'inline',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','__SHARED__':'true'}})
await copyFile('src/globals.css','docs/app.css')
