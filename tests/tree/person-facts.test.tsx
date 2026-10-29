import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { PersonFacts } from "@/components/tree/PersonFacts";
import type { PersonView } from "@/lib/tree/person";
import { person } from "./fixtures";

const view = (over: Partial<PersonView> = {}): PersonView => ({
  person: person({ id: "j", name: "Јован" }),
  name: "Јован",
  line: [],
  children: [],
  siblings: [],
  generation: 2,
  ...over,
});

test("parent and every child are links", () => {
  const html = renderToString(
    <PersonFacts view={view({ parent: { href: "/loze/h/petar", name: "Петар" }, line: [{ href: "/loze/h/petar", name: "Петар" }], children: [{ href: "/loze/h/a", name: "А" }, { href: "/loze/h/b", name: "Б" }] })} />,
  );
  expect(html).toContain('href="/loze/h/petar"');
  expect(html).toContain('href="/loze/h/a"');
  expect(html).toContain('href="/loze/h/b"');
});

test("rows without data are left out", () => {
  const html = renderToString(<PersonFacts view={view()} />);
  expect(html).not.toContain("Супружник");
  expect(html).not.toContain("Деца");
  expect(html).not.toContain("Страдање");
  expect(html).toContain("Колено");
});

test("Страдање with the note only when the person is a casualty", () => {
  const html = renderToString(<PersonFacts view={view({ person: person({ id: "j", name: "Јован", isCasualty: true, casualtyNote: "погинуо 1943." }) })} />);
  expect(html).toContain("Страдање");
  expect(html).toContain("погинуо 1943.");
});

test("the book's note on a person is shown as Белешка, and only when there is one", () => {
  const withNote = renderToString(<PersonFacts view={view({ person: person({ id: "j", name: "Јован", notes: "рудар, исељен у Београд" }) })} />);
  expect(withNote).toContain("Белешка");
  expect(withNote).toContain("рудар, исељен у Београд");
  expect(renderToString(<PersonFacts view={view()} />)).not.toContain("Белешка");
});

test("a casualty's note is not printed twice", () => {
  const html = renderToString(<PersonFacts view={view({ person: person({ id: "j", name: "Јорга", isCasualty: true, casualtyNote: "погинуо у интернацији", notes: "погинуо у интернацији" }) })} />);
  expect(html.match(/погинуо у интернацији/g)).toHaveLength(1);
  expect(html).not.toContain("Белешка");
});
