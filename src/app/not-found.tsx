import { Button, PageHeader } from "@/components/ui";

export default function NotFound() {
  return (
    <PageHeader scene="night" title="Off the line" lede="There is nothing at this address. The page may have moved, or the link may be old.">
      <Button href="/">Back to the top</Button>
    </PageHeader>
  );
}
