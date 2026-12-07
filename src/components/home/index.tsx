import { ArchiveBento } from "./archive-bento";
import { Stations } from "./stations";
import { Statement } from "./statement";
import { Pipeline } from "./pipeline";
import { Audiences } from "./audiences";
import { Closing } from "./closing";

export function HomeSections() {
  return (
    <>
      <ArchiveBento />
      <Stations />
      <Statement />
      <Pipeline />
      <Audiences />
      <Closing />
    </>
  );
}
