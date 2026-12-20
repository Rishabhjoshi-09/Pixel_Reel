const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const project=require('./engine')
process.chdir(__dirname)
async function main(){
  const settings=JSON.parse(fs.readFileSync('settings.json','utf8'))
  const files=(dir,pattern)=>fs.readdirSync(dir).filter(x=>pattern.test(x))
    .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(x=>path.join(dir,x))
  const names=files('photos',/\.(png|jpe?g|webp)$/i)
  if(!names.length)throw Error('Add JPG, PNG or WebP files to photos/ first.')
  const tracks=files('music',/\.(mp3|wav|aac|m4a|mp4|ogg|flac)$/i)
  const images=[]
  for(const file of names){console.log(file);images.push(await loadImage(file))}
  const reel=project(images,createCanvas,settings)
  const fps=30, frames=Math.round(reel.total*fps)
  const canvas=createCanvas(1080,1920),ctx=canvas.getContext('2d')
  fs.mkdirSync('output',{recursive:true})
  const target='output/reel-'+Date.now()+'.mp4'
  const ffmpeg=process.env.FFMPEG_PATH||require('ffmpeg-static')||'ffmpeg'
  const args=['-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0']
  if(tracks.length){
    console.log('Music',tracks[0])
    args.push('-ss',String(settings.start||0),'-i',tracks[0],'-map','0:v','-map','1:a:0','-c:a','aac','-b:a','192k')
  }
  args.push('-t',String(frames/fps),'-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',target)
  const child=spawn(ffmpeg,args,{stdio:['pipe','inherit','inherit']})
  const done=once(child,'close')
  child.stdin.on('error',()=>{})
  try{
    for(let i=0;i<frames;i++){
      reel.render(ctx,i/fps)
      if(i%30===0)console.log(Math.round(i*100/frames)+'%')
      const bytes=Buffer.from(ctx.getImageData(0,0,1080,1920).data.buffer)
      if(!child.stdin.write(bytes)){
        await new Promise((resolve,reject)=>{
          const stop=()=>{clean();reject(Error('FFmpeg stopped before the last frame.'))}
          const ready=()=>{clean();resolve()}
          function clean(){child.stdin.off('close',stop);child.stdin.off('drain',ready)}
          child.stdin.once('close',stop);child.stdin.once('drain',ready)
        })
      }
    }
  }finally{child.stdin.end()}
  if((await done)[0]!==0)throw Error('MP4 export failed.')
  console.log('Saved',target)
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
