import type { Metadata } from "next";
import { GalleryView } from "@/components/gallery/gallery-view";

export const metadata: Metadata = {
  title: "Media gallery",
  description: "Photographs and films from Antarctica, the Arctic and the Himalaya.",
};

export default function GalleryPage() {
  return <GalleryView />;
}
