// components/sections/SectionBlocks.tsx
import type { Block } from "@/content/sections/types";
import { Reveal } from "./Reveal";

export function SectionBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="mx-auto max-w-2xl">
      {blocks.map((b, i) => (
        <Reveal key={i} className="mb-8">
          {render(b)}
        </Reveal>
      ))}
    </div>
  );
}

function render(b: Block) {
  switch (b.kind) {
    case "heading":
      return <h2 className="font-serif text-3xl md:text-4xl text-bark mt-6 mb-2">{b.text}</h2>;
    case "paragraph":
      return <p className="font-serif text-lg md:text-xl text-bark/85 leading-relaxed">{b.text}</p>;
    case "pullquote":
      return (
        <blockquote className="border-l-2 border-ember pl-6 my-4">
          <p className="font-serif italic text-2xl text-bark/90 leading-snug">{b.text}</p>
          {b.cite && <cite className="font-sans text-sm text-bark/50 not-italic">— {b.cite}</cite>}
        </blockquote>
      );
    case "list": {
      const List = b.ordered ? "ol" : "ul";
      return (
        <List className={`font-serif text-lg text-bark/85 leading-relaxed pl-6 ${b.ordered ? "list-decimal" : "list-disc"}`}>
          {b.items.map((it, i) => <li key={i} className="mb-1">{it}</li>)}
        </List>
      );
    }
    case "stat":
      return (
        <div className="text-center py-4">
          <div className="font-serif text-5xl text-ember">{b.value}</div>
          <div className="font-sans text-sm uppercase tracking-wider text-bark/60 mt-1">{b.label}</div>
        </div>
      );
    default: {
      const _exhaustive: never = b;
      return _exhaustive;
    }
  }
}
