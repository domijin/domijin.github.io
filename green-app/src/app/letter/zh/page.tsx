import LetterPage, { letterMetadata } from "@/components/LetterPage";

export const metadata = letterMetadata(true);
export default function Page() {
  return <LetterPage zh={true} />;
}
