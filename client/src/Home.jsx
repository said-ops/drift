import { Captions, ShieldCheck, Sparkles, UserX } from "lucide-react";
import { editors, editorGroups } from "./editors.js";
import { toolIcons } from "./tool-icons.js";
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
      <nav className="tool-grid" aria-label="Editors">
        {editorGroups
          .flatMap(([, ids]) => ids)
          .map((id) => editors.find((t) => t.id === id))
          .map((tool) => {
            const Icon = toolIcons[tool.id];
            return (
              <a key={tool.id} href={tool.path}>
                <Icon className="tool-icon" aria-hidden="true" />
                <h2>{tool.title}</h2>
                <p>{tool.intro}</p>
                <p>{tool.detail}</p>
                <strong>Open {tool.title} →</strong>
              </a>
            );
          })}
      </nav>
      <div className="transcript-callout">
        <Captions className="tool-icon" aria-hidden="true" />
        <div>
          <h2>Only need the words?</h2>
          <p>
            The YouTube transcript tool reads a public video's captions, keeps
            subtitles written by a person separate from auto captions and
            machine translations, and saves the text as TXT, SRT or VTT. No
            captions on the video means no transcript. Drift does not recognise
            speech itself.
          </p>
        </div>
        <a href="/youtube-transcript/">Get a YouTube transcript →</a>
      </div>
    </main>
  );
}
