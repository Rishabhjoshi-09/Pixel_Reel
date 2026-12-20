let cuts=[],total=0,seconds=3.5,label="memory.js",wings=true
const {sin,cos,abs,min,max,PI}=Math
const clamp=x=>max(0,min(1,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}

// Give each point the colour of its destination in the portrait.
function sample(image,canvas) {
  canvas.width=canvas.height=180
  const brush=canvas.getContext('2d')
  brush.drawImage(image,0,0,180,180)
  const rgb=brush.getImageData(0,0,180,180).data
  let seed=31
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const points=[]
  for(let n=0;n<32400;n++){
    const x=(n%180)*6+3,y=Math.floor(n/180)*6+3
    const [r,g,b]=rgb.subarray(4*n,4*n+3)
    const colour='rgb('+r+','+g+','+b+')'
    const height=(1080-y)/1080
    const arrival=.145+.57*height+.105*((x-540)/540)**2
                  +.028*sin(x/90+y/105)+.058*rand()
    points.push({x,y,colour,arrival,a:rand(),b:rand(),n})
  }
  return {image,points}
}

function flight(c,points,p){
  c.font='bold 16px monospace'
  for(const dot of points){
    const wait=dot.arrival-p
    if(wait>.265)continue
    const k=clamp(wait/.265)
    const f=smooth(k)
    const spark=sin(k*PI)
    const launch=530+260*sin(15*dot.arrival)+300*(dot.a-.5)
    const x=dot.x+(launch-dot.x)*f+spark*(dot.b-.5)*310
    const y=dot.y+(1285-dot.y)*f+spark*(dot.a-.5)*180
    const size=wait>0 ? 1.4+3*(1-k) : 4.5+2*smooth(-wait*5)
    c.fillStyle=dot.colour
    c.globalAlpha=1-k*.76
    if(wait>0 && dot.n%35===0){
      c.fillStyle=dot.a>.5?'#EAE6DE':'#EF8557'
      c.fillText('01{}[]<>'[dot.n%8],x,y)
    }else{
      c.fillRect(x-size/2,y-size/2,size,size)
    }
  }
  c.globalAlpha=1
}

function drawPhoto(c,photos,t){
  const i=cuts.filter(start=>t>=start).length-1
  const age=t-cuts[i]
  const duration=seconds * (i === 0 ? 0.62 : 0.49)
  const p=clamp(age/duration)
  const next=cuts[i+1]||total
  const photo=photos[i]
  c.save()
  c.translate(0,24)
  if(p<1){
    flight(c,photo.points,p)
    c.globalAlpha=smooth((p-.76)/.24)
    c.drawImage(photo.image,0,0,1080,1080)
  }else{
    c.beginPath(); c.rect(0,0,1080,1080); c.clip()
    const amount=smooth((age-duration)/(next-cuts[i]-duration))
    const width=photo.crop ? 1080+amount*44 : 1080
    c.globalAlpha=i===photos.length-1?1:1-smooth((t-next+.18)/.18)
    c.drawImage(photo.image,(1080-width)/2,(1080-width)*.34,width,width)
  }
  c.restore()
  return p
}

function wingPosition(t,p){
  const drift=sin(t*2.1)
  const x=540+418*sin(10*p+.4)
  const y=1130-1125*p
  const rest=smooth((p-.5)/.17)
  return [x+(990-x)*rest+24*drift,y+(81-y)*rest+16*cos(6*t)]
}
function butterfly(c,t,p) {
  c.save()
  c.translate(...wingPosition(t,p))
  c.rotate(.17*cos(3*t))
  for (const side of [-1,1]) {
    c.save()
    c.scale(side*(.25+.75*abs(cos(10*t))),1)
    let blue = c.createLinearGradient(0,0,54,-18)
    blue.addColorStop(0,'#226192')
    blue.addColorStop(.58,'#EAE6DE')
    blue.addColorStop(1,'#226192')
    c.fillStyle = blue
    c.strokeStyle = '#EF8557'
    c.beginPath()
    c.moveTo(0,4)
    c.bezierCurveTo(16,-41,70,-51,48,-13)
    c.quadraticCurveTo(43,-1,27,4)
    c.bezierCurveTo(54,28,14,46,0,7)
    c.fill()
    c.stroke()
    c.restore()
  }
  c.fillStyle='#EAE6DE'
  c.fillRect(-2,-13,4,33)
  c.restore()
}

function drawEdit(c,t,photos,source) {
  c.fillStyle='#226192'
  c.fillRect(0,0,1080,1920)
  const p=drawPhoto(c,photos,t)
  if(wings) butterfly(c,t,p)
  c.font='28px "DejaVu Sans Mono", monospace'
  c.fillStyle='#EAE6DE'
  c.fillText(label,42,1182)
  c.fillStyle='#EAE6DE'
  c.fillRect(38,1228,1004,2)
  c.fillStyle='#EF8557'
  c.fillRect(38,1228,1004*t/total,2)
  const scroll = 2 + t*4.5
  c.font='22px "DejaVu Sans Mono", monospace'
  for (let i=0; i<20; i++) {
    const y=1288+i*33-(scroll%1)*33
    const n = (Math.floor(scroll)+i)%source.length
    c.globalAlpha = smooth((y-1248)/90)*smooth((1920-y)/120)
    c.fillStyle='rgba(234,230,222,.6)'
    c.fillText(String(n+1).padStart(3),29,y)
    const line=source[n]
    c.fillStyle=line.includes('function ')?'#EF8557':'#EAE6DE'
    c.fillText(line,102,y,950)
  }
  c.globalAlpha=1
}

// Shared by the offline editor and the frame-by-frame MP4 renderer.
function project(images,makeCanvas,options={}){
  seconds=Number(options.seconds??3.5)
  if(!images.length || !Number.isFinite(seconds) || seconds<2 || seconds>15)
    throw Error('Choose photos and a duration from 2 to 15 seconds.')
  label=(options.title||'memory.js').slice(0,32)
  wings=options.wings!==false
  cuts=images.map((_,i)=>seconds*i)
  total=images.length*seconds
  const photos=images.map(image=>{
    const square=makeCanvas(1080,1080), ctx=square.getContext('2d')
    // Browser canvas elements start at 300x150. Set the actual backing size.
    square.width=square.height=1080
    const iw=image.naturalWidth||image.width, ih=image.naturalHeight||image.height
    const crop=options.fit==='cover'
    const scale=(crop?max:min)(1080/iw,1080/ih)
    const w=iw*scale,h=ih*scale
    ctx.fillStyle='#EAE6DE'
    ctx.fillRect(0,0,1080,1080)
    ctx.drawImage(image,(1080-w)/2,(1080-h)/2,w,h)
    return {...sample(square,makeCanvas(180,180)),crop}
  })
  const source=[sample,flight,drawPhoto,wingPosition,butterfly,drawEdit].join('\n\n').split('\n')
  return {total,render(ctx,t){
    drawEdit(ctx,min(total-.00001,max(0,t)),photos,source)
  }}
}
if(typeof module!=='undefined')module.exports=project
