const fs=require('node:fs')
const html=fs.readFileSync('template.html','utf8').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>{
  const js=fs.readFileSync(name,'utf8')
  return '<script>\n'+js+'\n</script>'
})
fs.writeFileSync('index.html',html)
