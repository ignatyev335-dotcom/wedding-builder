import type { WeddingBuilderData } from "@/entities/wedding/model";
import { canSelectTemplate } from "@/invitations/registry";

// Only the couple's editable invitation content. Never rewind tokens, publication,
// live guest responses, team data, privacy settings or optimistic save revisions.
const fields = [
  "partnerOneName","partnerTwoName","weddingDate","ceremonyTime","timelineEvents",
  "currentTheme","photoComposer","coverFont","coverLayout","russianEdition","minimalEdition",
  "calendarStyle","timerStyle","countdownStyle","countdownTitle","colorPalette",
  "blockOrder","blockHeadings","moduleVisibility","hiddenBlocks","invitationText","venueName","venueAddress",
  "mapLatitude","mapLongitude","transferTime","transferMeetingPoint","transferDescription",
  "wishlistText","wishlistItems","noFlowersEnabled","noFlowersText","faqItems",
  "coordinatorName","coordinatorRole","coordinatorPhone","coordinatorTelegram","coordinatorWhatsapp",
  "musicTrack","musicTrackUrl","musicTrackTitle","customMusicDataUrl","customMusicName",
  "coverPhoto","heroImageDesktop","heroImageMobile","coverFocusDesktop","coverFocusMobile",
  "casketCrop","casketMobileCrop","galleryPhotos","dressMoodboard","venuePhoto","coordinatorPhoto",
  "postWeddingThankYouText","postWeddingPhotoUrl","postWeddingHeroImage","postWeddingAutoEnabled",
  "customQuestions","rsvpQuestionSettings",
] as const satisfies readonly (keyof WeddingBuilderData)[];
type Patch = Partial<WeddingBuilderData>;
type Entry = {before:Patch;after:Patch;keys:string;time:number};

// Keep only changed references. A whole gesture (including multi-setter template
// switches) is one entry, while contiguous keystrokes are grouped by field.
export function draftHistory() {
  const past:Entry[] = [], future:Entry[] = [];
  let boundary = true;
  return {
    split(){boundary=true;},
    record(prev:WeddingBuilderData,next:WeddingBuilderData,now:number) {
      const leftArchive = prev.currentTheme!==next.currentTheme && !canSelectTemplate(prev.currentTheme);
      if (prev.siteId!==next.siteId || prev.designPolicy!==next.designPolicy || leftArchive) {
        past.length=future.length=0;
        boundary=true;
        return true;
      }
      const changed = fields.filter(key=>prev[key]!==next[key]);
      if (!changed.length) return false;
      const keys=changed.join(",");
      const pick=(data:WeddingBuilderData):Patch=>Object.fromEntries(changed.map(key=>[key,data[key]]));
      const last=past.at(-1);
      const elapsed=last ? now-last.time : Infinity;
      if (!boundary && last && (elapsed<16 || (last.keys===keys && elapsed<720))) {
        last.before={...pick(prev),...last.before};
        Object.assign(last.after,pick(next));
        last.time=now;
      } else {
        past.push({keys,before:pick(prev),after:pick(next),time:now});
      }
      boundary=false;
      future.length=0;
      if (past.length>25) past.shift();
      return true;
    },
    status(){return {undo:past.length>0,redo:future.length>0};},
    move(redo:boolean) {
      const item=(redo?future:past).pop();
      if (!item) return;
      (redo?past:future).push(item);
      boundary=true;
      return redo?item.after:item.before;
    },
  };
}
