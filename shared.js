const $=sel=>document.querySelector(sel)
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
}
function renderIcons(){
 document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
}
renderIcons()
async function copy(value,button){
 try{await navigator.clipboard.writeText(value)}
 catch{
   const tmp=document.createElement('textarea')
   tmp.value=value;($('dialog[open]')||document.body).append(tmp)
   tmp.select();const ok=document.execCommand('copy');tmp.remove()
   if(!ok){prompt('请手动复制',value);return}
 }
 const html=button.innerHTML;button.textContent='已复制';button.disabled=true
 setTimeout(()=>{button.innerHTML=html;button.disabled=false},1400)
}
function showError(error){$('.error').textContent=error.message}
