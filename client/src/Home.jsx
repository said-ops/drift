import { ShieldCheck, Sparkles, UserX } from "lucide-react";
import ToolCarousel from "./ToolCarousel.jsx";
import Headline from "./components/Headline";

// The tools are the hero. No form to fill in and no account to make:
// pick the job, then open a file from your own device in that tool.
export default function Home() {
  return (
    <main className="home">
      <Headline prefix="Video tools that stay " accent="on your device." />
      <p className="intro">
        Trim, merge, split, compress, convert and resize video, edit, watermark, filter, blur and compress photos, make a PDF or a GIF, or
        cut audio, free in your browser. Your file is never uploaded.
      </p>
      <ul className="promises">
        <li>
          <ShieldCheck size={17} /> No upload
        </li>
        <li>
          <Sparkles size={17} /> No Drift watermark
        </li>
        <li>
          <UserX size={17} /> No sign-up
        </li>
      </ul>
      <ToolCarousel />
    </main>
  );
}
