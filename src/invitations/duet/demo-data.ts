import type {WeddingBuilderData} from "@/entities/wedding/model";

export function makeDuetDemo(demo:WeddingBuilderData):WeddingBuilderData {
  return {
    ...demo, slug:"duet-demo",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{ ...demo.moduleVisibility, TRANSFER:true },
    galleryPhotos:["cover-2027","atelier-finale","lake"].map(name=>"/vowly/landing/"+name+".webp"),
    venuePhoto:"/vowly/firebird/estate.webp",
    transferTime:"17:10", transferMeetingPoint:"Метро «Царицыно», выход № 1",
    dressMoodboard:["/vowly/firebird/gown.webp","/vowly/firebird/attire.webp"],
    coordinatorName:"Ксения", coordinatorPhoto:"/vowly/firebird/host.webp",
  };
}
