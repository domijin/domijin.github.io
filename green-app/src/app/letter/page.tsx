import LetterPage, { letterMetadata } from "@/components/LetterPage";

export const metadata = letterMetadata(false);
export default function Page() {
  return <LetterPage zh={false} />;
}
