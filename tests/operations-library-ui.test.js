const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.attributes={};this.value='';this.classList={add(){}};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
}
function find(node,cls){if(node.className===cls)return node;for(const child of node.children){const found=find(child,cls);if(found)return found;}}
test('library displays featured lessons, filters and renders reading panels',()=>{
  const context={document:{createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)}};
  vm.createContext(context);
  for(const f of ['operations-tutorials.js','operations-library-data.js','operations-library-ui.js'])
    vm.runInContext(fs.readFileSync(require.resolve('../'+f),'utf8'),context);
  const host=new Element('div');context.OperationsLibraryUI.mount(host);
  const grid=find(host,'ol-guide-grid'), search=find(host,'ol-search').children[1];
  assert.equal(grid.children.length,6);
  assert.ok(find(grid.children[0],'ol-reading-body'));
  search.value='CPC';search.events.input();
  assert.ok(grid.children.length>0);
  search.value='no-such-topic-xyz';search.events.input();
  assert.equal(grid.children[0].textContent,'没有找到匹配的指南，请尝试其他关键词或主题。');
  search.value='';search.events.input();
  const chips=find(host,'ol-category-list');
  chips.children[4].events.click();
  assert.ok(grid.children.length>0);
});
