// React Native Web does not implement the native multi-button Alert dialog.
export const Alert={
  alert(title,message='',buttons=[{text:'OK'}]){
    const dialog=document.createElement('dialog');
    dialog.style.cssText='border:0;border-radius:14px;padding:24px;max-width:min(420px,85vw);font:16px system-ui;color:#16351e;';
    const heading=document.createElement('strong');
    heading.textContent=title;
    dialog.appendChild(heading);
    const content=document.createElement('p');
    content.textContent=message;
    dialog.appendChild(content);
    for(const item of buttons){
      const button=document.createElement('button');
      button.textContent=item.text;
      button.style.cssText='padding:10px 15px;margin:4px;border:1px solid #598765;border-radius:8px;background:white;color:#184b27;cursor:pointer;';
      button.onclick=()=>{dialog.close();item.onPress?.();};
      dialog.appendChild(button);
    }
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.appendChild(dialog);
    dialog.showModal();
  }
};
