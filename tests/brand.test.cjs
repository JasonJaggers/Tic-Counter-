const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=(file)=>fs.readFileSync(require.resolve('../'+file));
test('SPEC uses the same install scope and its branded icons are available offline',()=>{
  const manifest=JSON.parse(read('manifest.webmanifest'));
  const html=read('index.html').toString();
  const worker=read('sw.js').toString();
  assert.match(html,/<h1>SPEC<\/h1>/);
  assert.equal(manifest.name,'SPEC');
  assert.equal(manifest.short_name,'SPEC');
  assert.equal(manifest.start_url,'./');
  assert.equal(manifest.scope,'./');
  assert.ok(html.includes('name="theme-color" content="'+manifest.theme_color+'"'));
  assert.ok(html.includes('rel="apple-touch-icon" href="spec-icon-180.png"'));
  assert.ok(worker.includes("REVISION='"+html.match(/name="app-version" content="([^"]+)/)[1]+"'"));
  for (const icon of [...manifest.icons,{src:'spec-icon-180.png',sizes:'180x180'}]){
    const png=read(icon.src);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
    assert.ok(worker.includes("'./"+icon.src+"'"));
  }
});
