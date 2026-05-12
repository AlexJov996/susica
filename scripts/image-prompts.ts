// Catalog of AI-generated images for the Sušica site.
// Each entry maps to public/generated/<slug>.webp.

export interface ImagePrompt {
  slug: string;
  prompt: string;
  /** Target aspect, drives final crop. */
  aspect: "16:9" | "4:3" | "1:1" | "3:4";
  /** Sharpening for textures. */
  texture?: boolean;
}

const COMMON_STYLE =
  "Soft painterly oil illustration, sepia and earth-tone palette of muted browns (#3a2a1f), olive (#7a8a5c), and faded gold (#d9c79a). Melancholic atmosphere, like an old book illustration. NO text, NO words, NO captions, NO modern elements.";

export const IMAGE_REGISTRY: ImagePrompt[] = [
  {
    slug: "hero/kosovo-dawn",
    prompt: `Dawn over the Kosovo plain near Gračanica monastery. Low fog hugs the ground, soft amber sunlight breaks the horizon. Distant Šar mountains silhouette. A solitary old oak tree stands in the foreground on a rolling hill. Sparse stone houses with red-tiled roofs in the middle distance. ${COMMON_STYLE} Cinematic wide composition.`,
    aspect: "16:9",
  },
  {
    slug: "era/despotovina",
    prompt: `Medieval Serbian fresco style. A 15th-century Orthodox monastery courtyard at dawn — Gračanica monastery's distinctive five-domed silhouette. Monks in dark robes walking. Stone walls warmed by morning light. Faded Byzantine icon style on plaster walls. ${COMMON_STYLE}`,
    aspect: "16:9",
  },
  {
    slug: "era/seoba",
    prompt: `The Great Serbian Migration of 1690. A long procession of refugees on a winter road through low hills — wagons pulled by oxen, families on foot carrying bundles, a Serbian Orthodox patriarch in dark vestments leading. Bare trees, light snow, gray-amber sky. Movement and exodus mood. ${COMMON_STYLE}`,
    aspect: "16:9",
  },
  {
    slug: "era/wwii",
    prompt: `A Serbian village in deep winter during World War II. Empty cobblestone street, frosted thatched roofs, smoke from a single chimney. A lone figure in dark coat walking. Heavy gray sky, somber muted tones. No people gathered — quiet aftermath of tragedy. ${COMMON_STYLE}`,
    aspect: "16:9",
  },
  {
    slug: "era/posleratna",
    prompt: `A Yugoslav village schoolhouse in late 1990s — single-story stone building with new tiled roof and a freshly painted wooden door. A handful of village children playing in the dirt yard. Distant Kosovo plain. Soft afternoon light, hopeful but worn atmosphere. ${COMMON_STYLE}`,
    aspect: "16:9",
  },
  {
    slug: "clans/rajkovcani",
    prompt: `Stylized Serbian Orthodox family crest. A central old oak tree with deep roots, symbolizing lineage. A small icon of Saint Demetrius (Sveti Dimitrije) above, in faded Byzantine style. Decorative scrollwork border. Square heraldic composition on aged parchment background. ${COMMON_STYLE}`,
    aspect: "1:1",
  },
  {
    slug: "clans/markovcani",
    prompt: `Stylized Serbian Orthodox family crest. A central wheat sheaf and a small Orthodox cross, symbols of the second main clan of Sušica. Decorative scrollwork border in sepia. Square heraldic composition on aged parchment background. ${COMMON_STYLE}`,
    aspect: "1:1",
  },
  {
    slug: "textures/bark",
    prompt: `Seamless tileable texture of dark oak tree bark. Deep grooves, rough texture, warm brown tones. Photo-realistic. NO color variations beyond brown. Suitable for 3D rendering as a repeatable texture.`,
    aspect: "1:1",
    texture: true,
  },
  {
    slug: "textures/leaf",
    prompt: `A single dried oak leaf on a transparent background, soft golden-olive color, slightly curled edges. Centered composition, photographic, isolated. Suitable for compositing.`,
    aspect: "1:1",
    texture: true,
  },
  {
    slug: "textures/parchment",
    prompt: `Aged parchment paper texture, warm sepia tones, slight stains and water marks, seamless tileable. No text, no writing, no decorations — pure paper surface only.`,
    aspect: "1:1",
    texture: true,
  },
  {
    slug: "author/krsta-portrait",
    prompt: `A stylized painterly portrait of an elderly Serbian historian, in his 70s. Kind weathered face, thoughtful eyes, gray-white hair and short beard. Wearing a dark wool jacket over a white shirt. Soft light from a window. Sitting at a wooden desk with old books and a single oil lamp. Side profile. ${COMMON_STYLE}`,
    aspect: "3:4",
  },
  {
    slug: "hero/seed-growing",
    prompt: `A single golden glowing seed sprouting from rich dark earth, sending up a delicate young oak sapling. Macro photographic style. Soft warm light. Symbolic of family lineage and renewal. ${COMMON_STYLE}`,
    aspect: "16:9",
  },
];
