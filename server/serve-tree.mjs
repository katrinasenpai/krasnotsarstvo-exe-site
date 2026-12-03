import { createServer } from 'node:http';
import { startTree } from './local-tree.mjs';

// Nginx forwards the public endpoint only. Moderation is available via SSH forwarding.
const origins = new Set(['https://krasnotsarstvo.ru','https://www.krasnotsarstvo.ru']);
const tree = await startTree({
  directory:process.env.WINTER_TREE_DATA || '/var/lib/krasnotsarstvo-tree',
  adminPort:Number(process.env.WINTER_TREE_ADMIN_PORT || 5186),
  allowedOrigins:origin => origins.has(origin),
  secure:true,
});
const server = createServer((req,res) => tree.handle(req,res,() => {
  res.writeHead(404);
  res.end();
}));
server.listen(Number(process.env.WINTER_TREE_PORT || 5185),'127.0.0.1');
function stop() { server.close(tree.close); }
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
