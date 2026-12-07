'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const zip=fs.readFileSync(path.join(__dirname,'game.zip'));
if(crypto.createHash('sha256').update(zip).digest('hex')!=="6efc2a8e88776f9d326d0f660bbbc525d980a60bed5f63c09b68cbbb9323840f")throw Error('Game package checksum mismatch');
const end=zip.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));if(end<0)throw Error('Invalid ZIP package');
const root=path.resolve(__dirname,'app');fs.mkdirSync(root,{recursive:true});let at=zip.readUInt32LE(end+16),total=0;
for(let i=0;i<zip.readUInt16LE(end+10);i++){
 if(zip.readUInt32LE(at)!==0x02014b50)throw Error('Invalid ZIP directory');
 const method=zip.readUInt16LE(at+10),size=zip.readUInt32LE(at+20),expanded=zip.readUInt32LE(at+24),nameLength=zip.readUInt16LE(at+28),extraLength=zip.readUInt16LE(at+30),commentLength=zip.readUInt16LE(at+32),offset=zip.readUInt32LE(at+42);
 const name=zip.subarray(at+46,at+46+nameLength).toString('utf8').replaceAll('\\','/');at+=46+nameLength+extraLength+commentLength;
 const parts=name.split('/');if(parts.length<2)continue;const relative=parts.slice(1).join('/');if(!relative||relative.endsWith('/'))continue;
 const destination=path.resolve(root,relative);if(!destination.startsWith(root+path.sep))throw Error('Invalid package path');
 if(zip.readUInt32LE(offset)!==0x04034b50)throw Error('Invalid ZIP entry');
 const start=offset+30+zip.readUInt16LE(offset+26)+zip.readUInt16LE(offset+28),compressed=zip.subarray(start,start+size);
 if(![0,8].includes(method)||(total+=expanded)>64*1024*1024)throw Error('Unsupported package entry');
 const body=method===8?zlib.inflateRawSync(compressed):compressed;if(body.length!==expanded)throw Error('Package size mismatch');
 fs.mkdirSync(path.dirname(destination),{recursive:true});fs.writeFileSync(destination,body);
}
if(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex')!=="53f4868d75de06a0e86ef3eb7b8e9d016259de70fcd60a9d2256b4314ee1b83e")throw Error('HTML checksum mismatch');
console.log('Game server unpacked and checksums verified.');
