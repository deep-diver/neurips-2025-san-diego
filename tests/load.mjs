import {build} from 'esbuild'
export async function moduleFor(path){
 const r=await build({bundle:true,entryPoints:[path],platform:'node',target:'es2022',write:false,format:'esm',logLevel:'error'})
 return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'))
}
