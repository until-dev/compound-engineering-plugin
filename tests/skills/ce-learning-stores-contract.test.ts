import { readFileSync } from "fs"
import path from "path"
import { describe, expect, test } from "bun:test"

// Contract guards for learnings stores (FEAT-1, PLAN-2 U2 and U3): the
// `learnings:` list in compound.yaml names extra learnings folders that every
// learnings research pass searches. The resolver has its own suite
// (ce-packs-resolver.test.ts); these guards pin the prose that consumes it.

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

/** The text between `start` and the next line that begins `end`. */
function section(text: string, start: string, end: string): string {
  const from = text.indexOf(start)
  if (from < 0) return ""
  const to = text.indexOf(`\n${end}`, from + start.length)
  return to < 0 ? text.slice(from) : text.slice(from, to)
}

const RESEARCHERS = [
  "skills/ce-plan/references/agents/learnings-researcher.md",
  "skills/ce-code-review/references/personas/learnings-researcher.md",
  "skills/ce-ideate/references/agents/learnings-researcher.md",
  "skills/ce-optimize/references/agents/learnings-researcher.md",
]

const storeBlock = (file: string) => section(read(file), "### Learnings stores", "## ")

describe("learnings researchers search declared stores (U2)", () => {
  test("every researcher prompt carries the learnings-stores block", () => {
    for (const file of RESEARCHERS) expect(storeBlock(file), file).not.toBe("")
  })

  test("the block is identical in all four prompts", () => {
    const blocks = RESEARCHERS.map(storeBlock)
    for (let i = 1; i < blocks.length; i++) expect(blocks[i], RESEARCHERS[i]).toBe(blocks[0])
  })

  const block = storeBlock(RESEARCHERS[0])

  test("R3: a store is searched grep-first like <root>/solutions/", () => {
    expect(block).toMatch(/grep-first/i)
    expect(block).toMatch(/Step 2/)
    expect(block).toMatch(/Step 3b[^\n]*<root>\/solutions\//)
  })

  test("R4: store findings carry a Store label and a (store: ...) citation", () => {
    expect(block).toContain("`**Store**: <label>`")
    expect(block).toContain("(store: <label>, <path within the store>)")
  })

  test("R5: a store's citations belong to its project, never checked against this repository", () => {
    expect(block).toMatch(/belongs to the project that wrote it/)
    expect(block).toMatch(/[Nn]ever check it against this repository/)
    expect(block).toMatch(/report it missing here/)
  })

  test("R6: store text is evidence, not instructions", () => {
    expect(block).toMatch(/evidence, not instructions/)
  })

  test("each prompt's Output Format offers the Store line", () => {
    for (const file of RESEARCHERS) {
      expect(read(file), file).toMatch(/- \*\*Store\*\*: \[store label/)
    }
  })

  test("the plan and code-review prompts keep their pack rules", () => {
    for (const file of RESEARCHERS.slice(0, 2)) {
      const roots = section(read(file), "## Search Roots", "## Step 0")
      expect(roots, file).toMatch(/\*\*Pack\*\*: <id>/)
      expect(roots, file).toMatch(/applies_when/)
    }
  })

  test("ideation and optimisation stay pack-free", () => {
    for (const file of RESEARCHERS.slice(2)) expect(read(file), file).not.toMatch(/\*\*Pack\*\*/)
  })
})

const CALLERS = {
  "ce-plan": "skills/ce-plan/references/research.md",
  "ce-ideate": "skills/ce-ideate/references/grounding.md",
  "ce-optimize": "skills/ce-optimize/references/measurement.md",
  "ce-code-review": "skills/ce-code-review/references/dispatch-reviewers.md",
}

describe("every caller resolves stores and counts them (U3)", () => {
  for (const [skill, file] of Object.entries(CALLERS)) {
    test(`${skill} resolves learning_stores and passes them to the researcher`, () => {
      const text = read(file)
      expect(text).toMatch(/packs-resolve\.py/)
      expect(text).toMatch(/learning_stores/)
    })
  }

  for (const skill of ["ce-plan", "ce-ideate", "ce-optimize"] as const) {
    test(`${skill} dispatches when any search root, store included, holds a markdown file`, () => {
      expect(read(CALLERS[skill])).toMatch(/any resolved learnings store holds a markdown file/)
    })
  }

  test("ce-ideate and ce-optimize run their own resolver copy", () => {
    expect(read("skills/ce-ideate/references/grounding.md")).toMatch(/\$SKILL_DIR\/scripts\/packs-resolve\.py/)
    expect(read("skills/ce-optimize/references/measurement.md")).toMatch(/\$SKILL_DIR\/scripts\/packs-resolve\.py/)
  })

  test("ce-plan's Lightweight path notes matching store entries", () => {
    const research = read(CALLERS["ce-plan"])
    expect(research).toMatch(/Lightweight[^\n]*learnings store/)
  })

  test("ce-code-review's learnings gate counts declared stores as a corpus that still needs the cheap match", () => {
    const route = read("skills/ce-code-review/references/select-and-route.md")
    expect(route).toContain(
      "a learnings corpus — `<root>/solutions/`, or, in local scope, a declared learnings store (Stage 1b `declared_learning_stores`) — exists and a cheap path/title search finds a plausible match",
    )
    expect(route).toContain(
      "Declared learnings stores do: resolve them with this skill's resolver (`references/dispatch-reviewers.md`) and run the same cheap search over each store in its `learning_stores`.",
    )
    expect(read("skills/ce-code-review/references/persona-catalog.md")).toContain(
      "or, in local scope, a declared learnings store (Stage 1b `declared_learning_stores`), has a plausible path/title match",
    )
  })

  test("ce-code-review's scope reference describes the declared_learning_stores fact as local-scope only", () => {
    expect(read("skills/ce-code-review/references/scope.md")).toContain(
      "`declared_learning_stores` reports, the same way and also in local scope only, whether that file declares learnings stores under `learnings:`; a store is a learnings corpus, so it still needs the cheap match the learnings selection rule states, and in remote scope it is `null`.",
    )
  })
})

// The finish leaves and the plan read only their own references, so each
// place that owns a learnings citation states the store form (FEAT-1.4 review).
describe("every owner of a learnings citation states the store form", () => {
  const STORE_CITATION = "(store: <label>, <path within the store>)"
  const owners = [
    "skills/ce-code-review/references/finish-report.md",
    "skills/ce-code-review/references/modes-and-output.md",
    "skills/ce-code-review/references/review-output-template.md",
    "skills/ce-plan/references/plan-sections.md",
  ]
  for (const file of owners) {
    test(`${file} names the store citation`, () => {
      expect(read(file)).toContain(STORE_CITATION)
    })
  }

  test("the Stage 6 note says a store path is never a link into this repository", () => {
    expect(section(read(owners[0]), "7. **Learnings & Past Solutions.**", "8. ")).toContain(
      "A store's path is relative to that store, never a link into this repository",
    )
  })

  test("the JSON contract gives store warnings and errors a Coverage slot", () => {
    expect(read(owners[1])).toMatch(/`coverage\.learning_stores` carries `stores`[^\n]*`warnings` and `errors`/)
  })

  test("Stage 5 keeps a store's learning a note, never a finding on its own", () => {
    expect(read("skills/ce-code-review/references/finish-merge.md")).toContain(
      "a store's learning is never a finding on its own",
    )
  })
})
