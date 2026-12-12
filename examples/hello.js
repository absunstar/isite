'use strict';
// Local demonstration only. Use reviewed source and isolated development environment.
const http = require('node:http');
const site = require('../index')({name:'isite-example',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:false},security:{enabled:false},session:{enabled:false,save:false,storage:'file'},https:{enabled:false}});
site.get({name:'/hello',public:true},(_req,res)=>res.json({message:'Hello from iSite'}));
const server=http.createServer(site.routing.handleServer);
if(require.main===module)server.listen(8080,'127.0.0.1',()=>console.log('Local example: http://127.0.0.1:8080/hello'));
module.exports=server;
