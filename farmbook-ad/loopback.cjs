// Remotion 4 listens on all interfaces by default. Keep video previews on this device.
const net = require('node:net');
const originalListen = net.Server.prototype.listen;
net.Server.prototype.listen = function (options, ...args) {
  if (options == null || typeof options === 'function') {
    if (typeof options === 'function') args.unshift(options);
    options = {host:'127.0.0.1',port:0};
  } else if (options && typeof options === 'object' && 'port' in options) {
    options = {...options, host:'127.0.0.1'};
  } else if (typeof options === 'number' && typeof args[0] === 'string') {
    args[0] = '127.0.0.1';
  } else if (typeof options === 'number') {
    args.unshift('127.0.0.1');
  }
  return originalListen.call(this, options, ...args);
};
