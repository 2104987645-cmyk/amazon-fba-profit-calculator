(function(){
  'use strict';
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  function enhance(){
    const section=document.getElementById('marketCalendar');
    const heading=section&&section.querySelector('.mc-heading');
    const live=heading&&heading.querySelector('.mc-live');
    if(!live||heading.querySelector('.mc-clock-controls'))return;
    section.dataset.clockRelease='20270101-2';
    const controls=document.createElement('span');
    controls.className='mc-clock-controls';
    live.before(controls);controls.append(live);
    const version=document.createElement('span');
    version.className='mc-clock-release';version.textContent='渐变版 2';
    const replay=document.createElement('button');
    replay.type='button';replay.className='mc-replay';replay.textContent='重播渐变';
    function sync(){replay.disabled=motion.matches;replay.title=motion.matches?'系统已开启减少动态效果':'重新开始时钟渐变动画';}
    replay.addEventListener('click',()=>{
      if(motion.matches)return;
      section.classList.add('mc-reset-motion');
      void section.offsetWidth;
      section.classList.remove('mc-reset-motion');
    });
    motion.addEventListener('change',sync);sync();
    controls.append(version,replay);
  }
  document.addEventListener('DOMContentLoaded',enhance);
  window.addEventListener('hashchange',enhance);
  if(document.readyState!=='loading')enhance();
})();
