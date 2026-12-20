// Assemble a static preview. Never check out a previous assets directory.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync as read,existsSync,cpSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'})
const [base,out,mode='forward']=process.argv.slice(2)
assert(/^[a-f0-9]{7,40}$/.test(base)&&['forward','rollback'].includes(mode))
const old=git('show',base+':index.html')
const html=mode==='rollback'?old:read('index.html','utf8')
assert(!git('diff','--name-only','--diff-filter=DMRT',base,'--','assets').trim(),'old assets must stay byte-identical')
const seen=new Set()
function check(source){
 for(const [,name] of source.matchAll(/\.\/(?:assets\/)?([\w.-]+\.(?:js|webp|json|jpg|mp3))\b/g)){
 if(seen.has(name))continue
 seen.add(name)
 const bytes=read('assets/'+name)
 assert(bytes.length>0,name)
 if(name.endsWith('.js'))check(bytes.toString())
 }
}
for(const s of [old,html]){
 assert(/src="\.\/assets\/main-[\w-]+\.js"/.test(s)&&s.includes('南大酷跑'))
 check(s)
}
if(out){
 assert(!existsSync(out)&&!resolve(out).startsWith(resolve('assets')+sep))
 mkdirSync(out)
 cpSync('assets',out+'/assets',{recursive:true})
 writeFileSync(out+'/index.html',html)
}
console.log(JSON.stringify({mode,dependencies:seen.size,entry:createHash('sha256').update(html).digest('hex')}))
