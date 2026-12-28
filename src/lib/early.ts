/**
 * The page is drawn before its code arrives. On a slow phone that gap can last seconds, and React
 * would drop anything tapped, picked or typed in it. EARLY_SCRIPT notes it; replayEarly applies it.
 */
export interface Early { el: Element; kind: "tap" | "tick" | "text"; value: string }

declare global {
  interface Window { __early?: Early[] | undefined }
}

// React can get ready in the middle of a tap. It then runs that tap on a button itself, so `heard` drops it
// from the notes. It misses choices, so those are noted at the click, before React can put the old one back.
// After 8 seconds it also says so, because a very old browser never gets ready at all.
// Runs in the page itself, so it is plain old JavaScript. Elements React already runs carry a
// "__react…" key: React handles those, so noting them too would apply one tap twice.
export const EARLY_SCRIPT = `(function(){var q=window.__early=[];function ours(t){for(var p in t)if(p.indexOf("__react")===0)return true;return false}function heard(e){var t=e.target&&e.target.closest&&e.target.closest("button");if(t&&ours(t))for(var i=q.length;i--;)if(q[i].el===t)q.splice(i,1)}function note(e){if(window.__early!==q)return;var t=e.target;if(!t||!t.closest)return;var k,v="";if(t.type==="radio"||t.type==="checkbox"){k="tick";v=t.checked?"1":""}else if(e.type==="click"){t=t.closest("button");if(!t||t.disabled)return;k="tap"}else if("value" in t){k="text";v=t.value}else return;if(k!=="tick"&&ours(t))return;for(var i=q.length;i--;)if(q[i].el===t)q.splice(i,1);q.push({el:t,kind:k,value:v})}document.addEventListener("click",note,true);document.addEventListener("input",note,true);window.addEventListener("click",heard);setTimeout(function(){if(window.__early===q)document.documentElement.setAttribute("data-waiting","")},8000)})()`;

export function replayEarly(): void {
  const noted = window.__early ?? [];
  delete window.__early;
  document.documentElement.removeAttribute("data-waiting");
  for (const { el, kind, value } of noted) {
    if (!el.isConnected) continue;
    if (kind === "tap") (el as HTMLButtonElement).click();
    else if (kind === "tick") {
      const box = el as HTMLInputElement;
      if (box.disabled) continue;
      // It can look chosen while React still has the old choice, so always put it back and choose it again.
      box.checked = value !== "1";
      box.click();
    } else retype(el as HTMLInputElement | HTMLTextAreaElement, value);
  }
}

/** Tells React about text it never saw. If the box now holds other words, a saved draft came back: leave it. */
function retype(box: HTMLInputElement | HTMLTextAreaElement, text: string) {
  if (box.disabled || (box.value !== "" && !box.value.startsWith(text))) return;
  const now = box.value || text; // React may have emptied the box while getting ready.
  const caret = box.selectionStart;
  // The prototype's setter goes round React's own record of the value, so React sees a change.
  const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), "value")!.set!;
  for (const v of ["", now]) {
    set.call(box, v);
    box.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (caret !== null && document.activeElement === box) box.setSelectionRange(caret, caret);
}
