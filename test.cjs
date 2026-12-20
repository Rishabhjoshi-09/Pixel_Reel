const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const project=require('./engine')
const img=createCanvas(64,32),c=img.getContext('2d')
c.fillStyle='#ff0000';c.fillRect(0,0,64,32)
const out=createCanvas(1080,1920).getContext('2d')
const reel=project([img,img],createCanvas,{seconds:2,wings:false})
assert.equal(reel.total,4)
for(const t of [0,.6,1.9,2,3.5,4])reel.render(out,t)
assert.deepEqual([...out.getImageData(540,540,1,1).data],[255,0,0,255])
assert.throws(()=>project([],createCanvas))
console.log('Renderer OK')
// Reproduce the default 300 x 150 canvas that a browser creates.
for(const [w,h] of [[360,640],[640,360],[512,512]]){
  const src=createCanvas(w,h),brush=src.getContext('2d')
  const scale=1080/Math.max(w,h)
  const corners=[[0,0],[w-10,0],[0,h-10],[w-10,h-10]]
  brush.fillStyle='#EF8557'
  for(const [x,y] of corners) brush.fillRect(x,y,10,10)
  const full=project([src],()=>createCanvas(300,150),{wings:false})
  for(const t of [2.2,3.49]){
    full.render(out,t)
    for(const [x,y] of corners){
      const px=Math.floor((1080-w*scale)/2+(x+5)*scale)
      const py=Math.floor(24+(1080-h*scale)/2+(y+5)*scale)
      assert.deepEqual([...out.getImageData(px,py,1,1).data],[239,133,87,255])
    }
  }
}
console.log('Portrait, landscape, square • all corners visible')
