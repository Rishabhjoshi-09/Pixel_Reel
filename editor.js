(()=>{
const el=id=>document.getElementById(id)
const screenCanvas=document.querySelector('canvas')
const ctx=screenCanvas.getContext('2d')
const audio=new Audio()
const items=[]
let reel, running=false, recording=false, animation, musicURL, sampleImage
let audioContext, destination, recorder, resultURL, startTime
function statusText(message){el('status').textContent=message}
function paint(t){
  reel.render(ctx,t)
  el('seek').value=t
  el('time').textContent=t.toFixed(1)+' / '+reel.total.toFixed(1)+' S'
}
function stopPreview(){
  cancelAnimationFrame(animation)
  running=false
  audio.pause()
  el('play').textContent='▶ Preview'
}
function refresh(){
  if(recording||(!sampleImage.naturalWidth&&!items.length))return
  stopPreview()
  el('save').hidden=true
  const seconds=Number(el('seconds').value)
  if(seconds<2||seconds>15){statusText('Choose 2–15 seconds per photo.');return}
  reel=project(items.length?items.map(v=>v.img):[sampleImage],(w,h)=>{const surface=document.createElement('canvas');surface.width=w;surface.height=h;return surface},
    {seconds,title:el('title').value,fit:el('fit').value,wings:el('wings').checked})
  el('seek').max=reel.total
  paint(seconds*.75)
  statusText(items.length?items.length+' photo(s) • '+reel.total.toFixed(1)+' seconds':'Sample photo • Add your own to replace it.')
}
function list(){
  const box=el('list')
  box.replaceChildren()
  items.forEach(({img,name},i)=>{
    const row=document.createElement('div'),caption=document.createElement('span')
    row.className='item'
    caption.textContent=(i+1)+'. '+name
    row.append(img.cloneNode(),caption)
    for(const [text,delta] of [['↑',-1],['↓',1],['×',0]]){
      const b=document.createElement('button')
      b.textContent=text
      b.disabled=!items[i+delta]
      b.onclick=()=>{
        if(delta) [items[i],items[i+delta]]=[items[i+delta],items[i]]
        else URL.revokeObjectURL(items.splice(i,1)[0].img.src)
        list()
      }
      row.append(b)
    }
    box.append(row)
  })
  refresh()
}
async function add(files){
  if(recording)return
  stopPreview()
  statusText("Reading photos…")
  const skipped=[]
  for(const file of Array.from(files)){
    const img=new Image()
    img.src=URL.createObjectURL(file)
    try{await img.decode();items.push({img,name:file.name})}
    catch{URL.revokeObjectURL(img.src);skipped.push(file.name)}
  }
  list()
  if(skipped.length)statusText('Could not load '+skipped.join(', '))
}
el('files').onchange=async e=>{await add(e.target.files)}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{
  e.preventDefault()
  if(recording)return
  const photos=[],music=[]
  for(const f of e.dataTransfer.files){
    if(/^(audio|video)\//.test(f.type)||/\.(mp3|wav|m4a|mp4|aac|ogg|webm)$/i.test(f.name))music.push(f)
    else photos.push(f)
  }
  if(music.length)setMusic(music[0])
  if(photos.length)add(photos)
}
for(const id of ['title','fit','seconds','wings','offset'])el(id).onchange=refresh
function setMusic(file){
  stopPreview()
  if(musicURL)URL.revokeObjectURL(musicURL)
  musicURL=file?URL.createObjectURL(file):null
  audio.onloadedmetadata=()=>{
    if(file)el('sound').textContent=file.name+' • '+audio.duration.toFixed(1)+' s'
  }
  audio.onerror=()=>{
    if(file)el('sound').textContent='Could not read this track. Try MP3 or WAV.'
  }
  if(file){audio.preload='auto';audio.src=musicURL;audio.load()}
  else {audio.removeAttribute('src');audio.load()}
  el('sound').textContent=file?file.name:'No soundtrack selected'
  el('clear').hidden=!file
  refresh()
}
el('track').onchange=e=>{if(e.target.files[0])setMusic(e.target.files[0])}
el('clear').onclick=()=>{el('track').value='';setMusic(null)}
el('seek').oninput=()=>{stopPreview();paint(+el('seek').value)}
function lock(flag){
  for(const id of ['settings','play','seek','export'])el(id).disabled=flag
  recording=flag
}
function capture(){
  const stream=screenCanvas.captureStream(30)
  if(musicURL)stream.addTrack(destination.stream.getAudioTracks()[0])
  const type=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
  if(!type)throw Error('No supported video encoder. Use npm run render.')
  const chunks=[]
  recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:12000000})
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onstop=()=>{
    stream.getVideoTracks().forEach(track=>track.stop())
    lock(false)
    if(!chunks.length){statusText('No video recorded. Use npm run render.');return}
    if(resultURL)URL.revokeObjectURL(resultURL)
    const save=el('save'),ext=type.includes('mp4')?'mp4':'webm'
    resultURL=URL.createObjectURL(new Blob(chunks,{type}))
    save.href=resultURL
    save.download='PixelReel.'+ext
    save.textContent='Save '+ext.toUpperCase()+' ↓'
    save.hidden=false
    statusText('Video ready • Save before changing the project.')
  }
  recorder.start()
}
async function play(exporting){
  if(!reel||!el('seconds').value||!el('seconds').reportValidity()||!el('offset').reportValidity())return
  stopPreview()
  lock(true)
  try{
    if(musicURL){
      if(!audioContext){
        audioContext=new AudioContext()
        destination=audioContext.createMediaStreamDestination()
        const source=audioContext.createMediaElementSource(audio)
        source.connect(destination)
        source.connect(audioContext.destination)
      }
      await audioContext.resume()
      const offset=Number(el('offset').value)
      audio.currentTime=offset
      await audio.play()
      if(offset>=audio.duration)throw Error('Song start is beyond the selected track.')
    }
    paint(0)
    if(exporting){
      el('save').hidden=true
      capture()
      statusText('Recording in real time • Keep this tab visible.')
    }else{
      lock(false)
      el('play').textContent='■ Stop'
      statusText('Previewing from the start')
    }
    startTime=performance.now()
    running=true
    function tick(){
      const time=(performance.now()-startTime)/1000
      paint(Math.min(time,reel.total))
      if(time<reel.total)animation=requestAnimationFrame(tick)
      else{
        stopPreview()
        if(exporting)recorder.stop()
        else statusText('Preview complete')
      }
    }
    tick()
  }catch(error){stopPreview();lock(false);statusText(error.message+' Try the MP4 renderer if needed.')}
}
el('play').onclick=()=>running?stopPreview():play(false)
el('export').onclick=()=>play(true)
sampleImage=new Image()
sampleImage.onload=refresh
sampleImage.src=demoURL

})()
