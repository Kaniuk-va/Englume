try{
 const choice=localStorage.getItem('englume.theme')||((JSON.parse(localStorage.getItem('englume.design.v2'))||{}).theme?'dark':'light');
 if(choice==='dark')document.documentElement.dataset.theme='dark'
}catch{}
