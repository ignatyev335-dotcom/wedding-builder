export function downloadTable(name:string, rows:(string|number)[][]){
  const csv=rows.map(row=>row.map(cell=>{
    const value=String(cell).replaceAll('"','""');
    return '"'+(/^[\s]*[=+@-]/.test(value)?"'":"")+value+'"';
  }).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download=name+".csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
