const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.attributes={};this.value='';this.classList={add(){}};}
  append(...nodes){this.children.push(...nodes);if(this.tag==='select'&&this.children.length===1)this.value=this.children[0].value;}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
}
test('library mounts and filters visible cards',()=>{
  const context={document:{createElement:tag=>new Element(tag)}};
  vm.createContext(context);
  for(const f of ['operations-library-data.js','operations-library-ui.js']) vm.runInContext(fs.readFileSync(require.resolve('../'+f),'utf8'),context);
  const host=new Element('div');context.OperationsLibraryUI.mount(host);
  const [, ,filters,count,grid,more]=host.children;
  assert.equal(grid.children.length,12);
  filters.children[0].value='CPC';filters.children[0].events.input();
  assert.ok(grid.children.length>0);assert.ok(count.textContent.includes('找到'));
  filters.children[0].value='no-such-thing';filters.children[0].events.input();
  assert.equal(grid.children[0].textContent,'没有匹配资料，请调整搜索或筛选条件。');
  assert.equal(more.hidden,true);
});
