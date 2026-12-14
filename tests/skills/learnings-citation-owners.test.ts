import { readFileSync } from "fs"
import path from "path"
import { describe, expect, test } from "bun:test"

// A learnings researcher prompt that teaches a citation marker, such as
// `(pack: <id>, <path within the pack>)`, only helps if the step that writes
// the reader's output states the same marker. That step often runs in another
// context that reads only its own references: ce-code-review's finish leaves,
// or the plan writer. A new knowledge source that adds a marker to the
// researcher and forgets those owners renders its results as this repo's files
// (docs/solutions/skill-design/new-knowledge-source-re-derives-persona-gate-and-route.md,
// point 3). This guard derives the markers from the researchers, so it covers
// the next source too.

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

function citationMarkers(text: string): string[] {
  const found = text.matchAll(/`(\(\w+: <[^>`]+>, <path within the [^>`]+>\))`/g)
  return [...new Set([...found].map((m) => m[1]))]
}

const ROUTES = [
  {
    researcher: "skills/ce-code-review/references/personas/learnings-researcher.md",
    owners: [
      "skills/ce-code-review/references/finish-report.md",
      "skills/ce-code-review/references/modes-and-output.md",
    ],
  },
  {
    researcher: "skills/ce-plan/references/agents/learnings-researcher.md",
    owners: ["skills/ce-plan/references/plan-sections.md"],
  },
]

describe("every citation marker a learnings researcher teaches is stated where its results are written", () => {
  for (const { researcher, owners } of ROUTES) {
    const markers = citationMarkers(read(researcher))

    test(`${researcher} teaches at least one citation marker`, () => {
      expect(markers.length).toBeGreaterThan(0)
    })

    for (const owner of owners) {
      test(`${owner} states every marker ${researcher} teaches`, () => {
        const text = read(owner)
        const missing = markers.filter((m) => !text.includes(m))
        expect(missing, `add these citation forms to ${owner}`).toEqual([])
      })
    }
  }
})
