// The end stop of scrollIntoView includes both the page toolbar and the
// letter's own margin. The fold must be flat by then, even on a short screen.
export function foldProgress(travel:number,height:number,letterTop:number,toolbar:number,margin:number) {
  const end=Math.max(1,Math.min(height*.435,letterTop-toolbar-margin-2));
  return Math.min(1,Math.max(0,travel/end));
}
