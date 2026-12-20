// Exact pure render routines from the candidate, with a fake camera & GPU.
import assert from 'node:assert/strict'
const cam={updateMatrixWorld(){}},clipMatrix={multiplyMatrices(){}}
const viewVolume={setFromProjectionMatrix(){},intersectsBox:box=>box.visible}
const surfaces=[]
function cullTerrain(){
 cam.updateMatrixWorld()
 viewVolume.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 for(const {g,cells} of surfaces){
  let dirty=-1,offset=0
  for(const cell of cells){
   const visible=viewVolume.intersectsBox(cell.box)
   if(cell.visible!==visible){cell.visible=visible;if(dirty<0)dirty=offset}
   if(visible)offset+=cell.block.length
  }
  if(dirty<0)continue
  let end=0
  for(const cell of cells)if(cell.visible){
   if(end>=dirty)g.index.array.set(cell.block,end)
   end+=cell.block.length
  }
  g.setDrawRange(0,end)
  if(end===dirty)continue
  // Merge pending writes if a draw was skipped. Prefix indices stay intact.
  for(const r of g.index.updateRanges)dirty=Math.min(dirty,r.start)
  g.index.clearUpdateRanges()
  g.index.addUpdateRange(dirty,end-dirty)
  g.index.needsUpdate=true
 }
}
function uploadInstances(batch,count){
 batch.count=count
 if(!count)return
 const matrix=batch.instanceMatrix
 matrix.clearUpdateRanges()
 matrix.addUpdateRange(0,count*16)
 matrix.needsUpdate=true
}
const attr=n=>({array:new Uint32Array(n),updateRanges:[],clearUpdateRanges(){this.updateRanges=[]},
 addUpdateRange(start,count){this.updateRanges.push({start,count})}})
const cells=Array.from({length:71},(_,i)=>({box:{},block:Uint32Array.from({length:i%9+1},()=>i+1)}))
const g={index:attr(800),setDrawRange(start,count){this.count=count}}
surfaces.push({g,cells})
const gpu=new Uint32Array(800)
let seed=7
for(let n=0;n<10000;n++){
 for(const c of cells){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  if(n%19===0)c.box.visible=false
  else if(n%23===0)c.box.visible=true
  else if(seed%10===0)c.box.visible=!c.box.visible
 }
 cullTerrain()
 if(n%7===0)continue
 for(const {start,count} of g.index.updateRanges)gpu.set(g.index.array.subarray(start,start+count),start)
 g.index.clearUpdateRanges()
 assert.deepEqual([...gpu.slice(0,g.count)],cells.filter(c=>c.box.visible).flatMap(c=>[...c.block]))
}
for(const count of [0,1,2,132,192]){
 const b={instanceMatrix:attr(192*16)}
 uploadInstances(b,count)
 assert.equal(b.count,count)
 assert.equal(b.instanceMatrix.updateRanges[0]?.count??0,count*16)
}
console.log('PASS: 10000 visibility transitions, skipped uploads and five instance counts')
