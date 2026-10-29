// Pictures and their captions from a Word document, in reading order.
// A caption is the text box drawn with the picture, or else the next short paragraph after it.

export interface DocxImage {
  media: string;
  caption: string;
}

const text = (xml: string) =>
  [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("").replace(/\s+/g, " ").trim();

const looksLikeCaption = (s: string) => s.length > 0 && s.length <= 140 && !/[.!?]$/.test(s);

export function extractDocxImages(documentXml: string, relsXml: string): DocxImage[] {
  const targets = new Map([...relsXml.matchAll(/Id="([^"]+)"[^>]*Target="media\/([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const paragraphs = documentXml.split(/<w:p[ >]/).slice(1);
  const out: DocxImage[] = [];
  paragraphs.forEach((para, i) => {
    for (const [, id] of para.matchAll(/r:embed="([^"]+)"/g)) {
      const media = targets.get(id);
      if (!media || !/\.(jpe?g|png|gif|webp|tiff?)$/i.test(media)) continue;
      const box = /<w:txbxContent>([\s\S]*?)<\/w:txbxContent>/.exec(para);
      let caption = box ? text(box[1]) : "";
      if (!looksLikeCaption(caption)) {
        caption = "";
        for (const next of paragraphs.slice(i + 1, i + 4)) {
          const s = text(next);
          if (!s) continue;
          if (looksLikeCaption(s)) caption = s;
          break;
        }
      }
      out.push({ media, caption });
    }
  });
  return out;
}
