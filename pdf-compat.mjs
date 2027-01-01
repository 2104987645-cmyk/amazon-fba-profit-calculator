// Compatibility for the JavaScript features used by the bundled PDF.js build.
function define(target, name, value) {
  if (typeof target[name] !== 'function') Object.defineProperty(target, name, {value, writable:true, configurable:true});
}
for (const C of [Map, WeakMap]) {
  define(C.prototype, 'getOrInsertComputed', function(key, callback) {
    if (!this.has(key)) this.set(key, callback(key));
    return this.get(key);
  });
}
define(Promise, 'withResolvers', function() {
  let resolve, reject;
  const promise = new this((a,b) => {resolve=a; reject=b;});
  return {promise,resolve,reject};
});
define(Promise, 'try', function(callback, ...args) {
  return new this(resolve=>resolve(callback(...args)));
});
define(URL, 'parse', function(input, base) {try {return new URL(input,base);} catch {return null;}});
define(Uint8Array.prototype, 'toHex', function() {
  return Array.from(this, n=>n.toString(16).padStart(2,'0')).join('');
});
define(Uint8Array, 'fromBase64', function(input) {
  const s=atob(input), bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++) bytes[i]=s.charCodeAt(i);
  return bytes;
});
define(Uint8Array.prototype, 'toBase64', function() {
  let s='';for(let i=0;i<this.length;i+=8192) s+=String.fromCharCode(...this.subarray(i,i+8192));
  return btoa(s);
});
define(Set.prototype, 'intersection', function(other) {
  const result=new Set();for(const x of this)if(other.has(x))result.add(x);return result;
});
define(Set.prototype, 'union', function(other) {return new Set([...this,...other.keys()]);});

if(typeof Response!=='undefined')define(Response.prototype,'bytes',async function(){return new Uint8Array(await this.arrayBuffer());});
