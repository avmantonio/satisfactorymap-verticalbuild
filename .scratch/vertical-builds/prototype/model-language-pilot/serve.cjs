// Local-only prototype server. Uses the product checkout's existing Three.js.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vendor = path.resolve(__dirname, '../../../../../satisfactorymap/map/static/map/vendor');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
http.createServer((req,res)=>{
  const name = new URL(req.url,'http://127.0.0.1').pathname;
  const files = {'/':path.join(__dirname,'index.html'),'/index.html':path.join(__dirname,'index.html'),'/pilot.js':path.join(__dirname,'pilot.js'),'/vendor/three.module.min.js':path.join(vendor,'three.module.min.js'),'/vendor/OrbitControls.js':path.join(vendor,'OrbitControls.js')};
  const file = files[name];
  if (!file) {res.writeHead(404);res.end('Not found');return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(500);res.end(error.message);return;}res.setHeader('Content-Type',types[path.extname(file)]);res.end(data);});
}).listen(8796,'127.0.0.1',()=>console.log('Piloto 88: http://127.0.0.1:8796'));
